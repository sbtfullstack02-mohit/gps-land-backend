/**
 * Authentication Service (Business Logic Layer)
 * ----------------------------------------------------------------------------
 * Coordinates the OTP-based registration workflow using the single `users`
 * collection in MongoDB:
 *   Step 1 (`registerUser`):
 *     Checks if email is already verified in `users`. Generates a dummy
 *     6-digit OTP, saves the user with `isVerified: false` + temporary OTP
 *     fields inside `users`, and prints the OTP in the server terminal.
 *   Optional (`resendRegistrationOtp`):
 *     Enforces resend cooldown (30s) and max resend limit (3), invalidates
 *     the previous OTP, generates a fresh 6-digit OTP, resets expiry (5 min),
 *     and prints the new OTP in the terminal.
 *   Step 2 (`verifyRegistrationOtp`):
 *     Checks OTP expiry and failed guess limit (max 5). On valid OTP, sets
 *     `isVerified: true` and removes (`$unset`) all temporary OTP fields.
 *
 * Dependencies are injected via `createAuthService` (Dependency Inversion
 * Principle) for clean testing and future extensibility.
 */

const defaultUserRepository = require("../repositories/user.repository");
const { generateNumericToken } = require("../utils/tokenGenerator");
const AppError = require("../utils/appError");

const OTP_LENGTH = 6;
const DEFAULT_OTP_POLICY = Object.freeze({
  otpTtlMs: 5 * 60 * 1000, // 5 minutes for OTP validity
  sessionTtlMs: 15 * 60 * 1000, // 15 minutes for unverified signup session
  resendCooldownMs: 30 * 1000, // 30 seconds between resends
  maxResends: 3, // Max OTP resends per signup session
  maxAttempts: 5, // Max wrong OTP attempts before invalidation
});

/**
 * Formats a verified MongoDB user document into a clean API response object.
 *
 * @param {object} userDoc - Verified user document from `users`.
 * @returns {object} Public user representation.
 */
function formatUserResponse(userDoc) {
  return {
    id: userDoc._id,
    firstName: userDoc.firstName,
    lastName: userDoc.lastName,
    email: userDoc.email,
    isVerified: userDoc.isVerified,
    createdAt: userDoc.createdAt,
  };
}

/**
 * Logs the generated dummy OTP clearly in the server terminal so developers
 * can read and test it without needing an external email/SMS provider.
 */
function logOtpToTerminal(
  email,
  otp,
  { isResend = false, expiresInMinutes = 5 } = {}
) {
  const label = isResend ? "Resent Registration OTP" : "Registration OTP";
  console.log("========================================");
  console.log(`[OTP] ${label} for ${email}: ${otp}`);
  console.log(`[OTP] This OTP expires in ${expiresInMinutes} minutes.`);
  console.log("========================================");
}

/**
 * Converts a millisecond duration into whole minutes (minimum 1).
 */
function msToMinutes(ms) {
  return Math.max(1, Math.ceil(ms / 60000));
}

/**
 * Factory function creating the auth service with injected dependencies.
 */
function createAuthService({
  userRepository = defaultUserRepository,
  tokenGenerator = generateNumericToken,
  otpLogger = logOtpToTerminal,
  policy = DEFAULT_OTP_POLICY,
} = {}) {
  const { otpTtlMs, sessionTtlMs, resendCooldownMs, maxResends, maxAttempts } =
    policy;
  const expiresInMinutes = msToMinutes(otpTtlMs);
  const resendCooldownSeconds = Math.ceil(resendCooldownMs / 1000);

  /**
   * Step 1: Saves an unverified user (`isVerified: false`) with a dummy
   * 6-digit OTP inside `users` and displays the OTP in the server terminal.
   */
  async function registerUser({ firstName, lastName, email }) {
    const normalizedEmail = email.trim().toLowerCase();

    // Reject if a VERIFIED user already exists with this email
    const existingUser = await userRepository.findByEmail(normalizedEmail);
    if (existingUser && existingUser.isVerified) {
      throw new AppError(
        "An account with this email address is already registered.",
        409
      );
    }

    const otp = tokenGenerator(OTP_LENGTH);
    const now = Date.now();

    // Save/refresh unverified signup directly inside the `users` collection
    await userRepository.upsertUnverifiedUser({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: normalizedEmail,
      otp,
      otpExpiresAt: new Date(now + otpTtlMs),
      sessionExpiresAt: new Date(now + sessionTtlMs),
      lastSentAt: new Date(now),
    });

    otpLogger(normalizedEmail, otp, { isResend: false, expiresInMinutes });

    return {
      email: normalizedEmail,
      expiresInMinutes,
      resendCooldownSeconds,
    };
  }

  /**
   * Regenerates a fresh 6-digit OTP for an unverified user in `users`.
   * Enforces 30s cooldown and max 3 resends.
   */
  async function resendRegistrationOtp({ email }) {
    const normalizedEmail = email.trim().toLowerCase();

    const userRecord = await userRepository.findByEmail(normalizedEmail);
    if (!userRecord) {
      throw new AppError(
        "No pending registration found for this email or your session expired. Please register again.",
        400
      );
    }

    if (userRecord.isVerified) {
      throw new AppError(
        "An account with this email address is already registered.",
        409
      );
    }

    if (userRecord.resendCount >= maxResends) {
      throw new AppError(
        `Maximum OTP resend limit (${maxResends}) reached. Please register again.`,
        429
      );
    }

    const elapsedMs = Date.now() - new Date(userRecord.lastSentAt).getTime();
    if (elapsedMs < resendCooldownMs) {
      const retryAfterSeconds = Math.ceil((resendCooldownMs - elapsedMs) / 1000);
      throw new AppError(
        `Please wait ${retryAfterSeconds} second(s) before requesting a new OTP.`,
        429
      );
    }

    const newOtp = tokenGenerator(OTP_LENGTH);
    const now = Date.now();

    const updatedRecord = await userRepository.updateOtpForUnverifiedUser({
      email: normalizedEmail,
      otp: newOtp,
      otpExpiresAt: new Date(now + otpTtlMs),
      sessionExpiresAt: new Date(now + sessionTtlMs),
      lastSentAt: new Date(now),
    });

    if (!updatedRecord) {
      throw new AppError(
        "No pending registration found for this email or your session expired. Please register again.",
        400
      );
    }

    otpLogger(normalizedEmail, newOtp, { isResend: true, expiresInMinutes });

    return {
      email: normalizedEmail,
      expiresInMinutes,
      resendCooldownSeconds,
      resendsRemaining: Math.max(0, maxResends - updatedRecord.resendCount),
    };
  }

  /**
   * Step 2: Verifies the submitted 6-digit OTP.
   * On match, marks the user `isVerified: true` and removes temporary OTP fields.
   */
  async function verifyRegistrationOtp({ email, otp }) {
    const normalizedEmail = email.trim().toLowerCase();
    const submittedOtp = otp.trim();

    const userRecord = await userRepository.findByEmail(normalizedEmail);
    if (!userRecord) {
      throw new AppError(
        "No pending registration found for this email or your session expired. Please register again.",
        400
      );
    }

    if (userRecord.isVerified) {
      throw new AppError(
        "An account with this email address is already registered.",
        409
      );
    }

    if (!userRecord.otp) {
      throw new AppError(
        "This OTP has been invalidated due to too many failed attempts. Please request a new OTP.",
        400
      );
    }

    if (Date.now() > new Date(userRecord.otpExpiresAt).getTime()) {
      throw new AppError(
        "OTP has expired. Please call /api/auth/resend-otp to generate a new OTP.",
        400
      );
    }

    if (userRecord.otp !== submittedOtp) {
      const attemptState = await userRepository.recordFailedOtpAttempt(
        normalizedEmail,
        maxAttempts
      );

      if (attemptState && attemptState.locked) {
        throw new AppError(
          "Too many invalid OTP attempts. This OTP is now invalidated — please request a new OTP.",
          400
        );
      }

      const remaining = attemptState ? attemptState.remainingAttempts : 0;
      throw new AppError(
        `Invalid OTP. You have ${remaining} attempt(s) remaining.`,
        400
      );
    }

    const verifiedUser = await userRepository.markUserAsVerified(normalizedEmail);
    if (!verifiedUser) {
      throw new AppError(
        "An account with this email address is already registered.",
        409
      );
    }

    return formatUserResponse(verifiedUser);
  }

  return {
    registerUser,
    resendRegistrationOtp,
    verifyRegistrationOtp,
  };
}

const authService = createAuthService();

module.exports = {
  ...authService,
  createAuthService,
  DEFAULT_OTP_POLICY,
};
