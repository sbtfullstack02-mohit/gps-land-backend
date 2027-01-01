/**
 * Authentication Service (Business Logic Layer)
 * ----------------------------------------------------------------------------
 * Coordinates both email OTP flows using the single `users` collection:
 *
 * Registration Flow:
 *   1. `registerUser`            — Save unverified user + 6-digit OTP, log to terminal.
 *   2. `resendRegistrationOtp`   — Regenerate OTP (30s cooldown, max 3 resends).
 *   3. `verifyRegistrationOtp`   — Verify OTP, set `isVerified: true`, `$unset` OTP fields.
 *
 * Login Flow:
 *   1. `requestLoginOtp`         — Require verified user, enforce 30s cooldown,
 *                                  generate fresh 6-digit OTP, log to terminal.
 *   2. `verifyLoginOtp`          — Verify OTP, check expiry & max 5 attempts,
 *                                  `$unset` login OTP fields, return user profile.
 *
 * Shared helpers (`logOtpToTerminal`, `assertCooldownElapsed`,
 * `verifySubmittedOtp`) follow DRY so registration and login share the exact
 * same security and expiry rules.
 */

const defaultUserRepository = require("./user.repository");
const { generateNumericToken } = require("../../utils/tokenGenerator");
const { signAccessToken } = require("../../utils/jwt");
const { toUnixMs } = require("../../utils/timestamp");
const AppError = require("../../utils/appError");

const OTP_LENGTH = 6;
const DEFAULT_OTP_POLICY = Object.freeze({
  otpTtlMs: 5 * 60 * 1000, // 5 minutes for OTP validity
  sessionTtlMs: 15 * 60 * 1000, // 15 minutes for unverified signup session
  resendCooldownMs: 30 * 1000, // 30 seconds between OTP requests
  maxResends: 3, // Max OTP resends per registration session
  maxAttempts: 5, // Max wrong OTP attempts before invalidation
});

/**
 * Formats a verified MongoDB user document into a clean API response object.
 */
function formatUserResponse(userDoc) {
  return {
    id: userDoc._id,
    firstName: userDoc.firstName,
    lastName: userDoc.lastName,
    email: userDoc.email,
    isVerified: userDoc.isVerified,
    createdAt: toUnixMs(userDoc.createdAt),
  };
}

/**
 * Logs the generated dummy OTP clearly in the server terminal so developers
 * can read and test it without needing an external email/SMS provider.
 */
function logOtpToTerminal(
  email,
  otp,
  { purpose = "Registration OTP", expiresInMinutes = 5 } = {}
) {
  console.log("========================================");
  console.log(`[OTP] ${purpose} for ${email}: ${otp}`);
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
 * Throws 429 Too Many Requests if an OTP was sent too recently.
 */
function assertCooldownElapsed(lastSentAt, resendCooldownMs) {
  if (!lastSentAt) {
    return;
  }

  const elapsedMs = Date.now() - new Date(lastSentAt).getTime();
  if (elapsedMs < resendCooldownMs) {
    const retryAfterSeconds = Math.ceil((resendCooldownMs - elapsedMs) / 1000);
    throw new AppError(
      `Please wait ${retryAfterSeconds} second(s) before requesting a new OTP.`,
      429
    );
  }
}

/**
 * Factory function creating the auth service with injected dependencies.
 */
function createAuthService({
  userRepository = defaultUserRepository,
  tokenGenerator = generateNumericToken,
  accessTokenSigner = signAccessToken,
  otpLogger = logOtpToTerminal,
  policy = DEFAULT_OTP_POLICY,
} = {}) {
  const { otpTtlMs, sessionTtlMs, resendCooldownMs, maxResends, maxAttempts } =
    policy;
  const expiresInMinutes = msToMinutes(otpTtlMs);
  const resendCooldownSeconds = Math.ceil(resendCooldownMs / 1000);

  /**
   * Shared OTP verification check used by both registration and login (DRY).
   * Validates:
   * - Active OTP exists (not locked out / not missing).
   * - OTP has not expired.
   * - Submitted OTP matches (otherwise records failed attempt & locks at max).
   */
  async function verifySubmittedOtp({
    userRecord,
    submittedOtp,
    normalizedEmail,
    isVerifiedAccount,
    resendHintPath,
  }) {
    if (!userRecord.otp) {
      throw new AppError(
        `No active OTP found (or it was invalidated after too many failed attempts). Please call ${resendHintPath} to generate a new OTP.`,
        400
      );
    }

    if (Date.now() > new Date(userRecord.otpExpiresAt).getTime()) {
      throw new AppError(
        `OTP has expired. Please call ${resendHintPath} to generate a new OTP.`,
        400
      );
    }

    if (userRecord.otp !== submittedOtp) {
      const attemptState = await userRepository.recordFailedOtpAttempt(
        normalizedEmail,
        maxAttempts,
        isVerifiedAccount
      );

      if (attemptState && attemptState.locked) {
        throw new AppError(
          `Too many invalid OTP attempts. This OTP is now invalidated — please call ${resendHintPath} to get a new OTP.`,
          400
        );
      }

      const remaining = attemptState ? attemptState.remainingAttempts : 0;
      throw new AppError(
        `Invalid OTP. You have ${remaining} attempt(s) remaining.`,
        400
      );
    }
  }

  /**
   * Registration Step 1: Save unverified user + 6-digit OTP inside `users`.
   */
  async function registerUser({ firstName, lastName, email }) {
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await userRepository.findByEmail(normalizedEmail);
    if (existingUser && existingUser.isVerified) {
      throw new AppError(
        "An account with this email address is already registered.",
        409
      );
    }

    const otp = tokenGenerator(OTP_LENGTH);
    const now = Date.now();

    await userRepository.upsertUnverifiedUser({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: normalizedEmail,
      otp,
      otpExpiresAt: new Date(now + otpTtlMs),
      sessionExpiresAt: new Date(now + sessionTtlMs),
      lastSentAt: new Date(now),
    });

    otpLogger(normalizedEmail, otp, {
      purpose: "Registration OTP",
      expiresInMinutes,
    });

    return {
      email: normalizedEmail,
      expiresInMinutes,
      resendCooldownSeconds,
    };
  }

  /**
   * Registration Resend: Regenerate a fresh 6-digit OTP for an unverified user.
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

    assertCooldownElapsed(userRecord.lastSentAt, resendCooldownMs);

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

    otpLogger(normalizedEmail, newOtp, {
      purpose: "Resent Registration OTP",
      expiresInMinutes,
    });

    return {
      email: normalizedEmail,
      expiresInMinutes,
      resendCooldownSeconds,
      resendsRemaining: Math.max(0, maxResends - updatedRecord.resendCount),
    };
  }

  /**
   * Registration Step 2: Verify OTP, mark `isVerified: true`, remove OTP fields.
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

    await verifySubmittedOtp({
      userRecord,
      submittedOtp,
      normalizedEmail,
      isVerifiedAccount: false,
      resendHintPath: "/api/auth/resend-otp",
    });

    const verifiedUser = await userRepository.markUserAsVerified(normalizedEmail);
    if (!verifiedUser) {
      throw new AppError(
        "An account with this email address is already registered.",
        409
      );
    }

    const user = formatUserResponse(verifiedUser);
    const token = accessTokenSigner(user);

    return { user, token };
  }

  /**
   * Login Step 1: Validate that a verified account exists for `email`,
   * enforce 30s cooldown, generate a fresh 6-digit login OTP, save it on the
   * user document (without touching `isVerified` or `sessionExpiresAt`), and
   * display the OTP in the server terminal.
   */
  async function requestLoginOtp({ email }) {
    const normalizedEmail = email.trim().toLowerCase();

    const userRecord = await userRepository.findByEmail(normalizedEmail);
    if (!userRecord || !userRecord.isVerified) {
      throw new AppError(
        "No verified account found with this email address. Please register first.",
        404
      );
    }

    assertCooldownElapsed(userRecord.lastSentAt, resendCooldownMs);

    const loginOtp = tokenGenerator(OTP_LENGTH);
    const now = Date.now();

    await userRepository.updateLoginOtp({
      email: normalizedEmail,
      otp: loginOtp,
      otpExpiresAt: new Date(now + otpTtlMs),
      lastSentAt: new Date(now),
    });

    otpLogger(normalizedEmail, loginOtp, {
      purpose: "Login OTP",
      expiresInMinutes,
    });

    return {
      email: normalizedEmail,
      expiresInMinutes,
      resendCooldownSeconds,
    };
  }

  /**
   * Login Step 2: Verify the submitted 6-digit login OTP for a verified user.
   * On match, clears temporary login OTP fields and returns the user profile.
   */
  async function verifyLoginOtp({ email, otp }) {
    const normalizedEmail = email.trim().toLowerCase();
    const submittedOtp = otp.trim();

    const userRecord = await userRepository.findByEmail(normalizedEmail);
    if (!userRecord || !userRecord.isVerified) {
      throw new AppError(
        "No verified account found with this email address. Please register first.",
        404
      );
    }

    await verifySubmittedOtp({
      userRecord,
      submittedOtp,
      normalizedEmail,
      isVerifiedAccount: true,
      resendHintPath: "/api/auth/login",
    });

    const loggedInUser = await userRepository.clearLoginOtp(normalizedEmail);
    const user = formatUserResponse(loggedInUser || userRecord);
    const token = accessTokenSigner(user);

    return { user, token };
  }

  return {
    registerUser,
    resendRegistrationOtp,
    verifyRegistrationOtp,
    requestLoginOtp,
    verifyLoginOtp,
  };
}

const authService = createAuthService();

module.exports = {
  ...authService,
  createAuthService,
  DEFAULT_OTP_POLICY,
};
