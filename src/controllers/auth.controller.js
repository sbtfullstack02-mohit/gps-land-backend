/**
 * Authentication Controller (HTTP Presentation Layer)
 * ----------------------------------------------------------------------------
 * Responsible strictly for translating HTTP requests into service calls and
 * returning consistent JSON responses via `sendSuccess`.
 *
 * Note: Express 5 automatically forwards rejected promises from `async`
 * handlers to the global error middleware.
 */

const authService = require("../services/auth.service");
const { sendSuccess } = require("../utils/apiResponse");

/**
 * Handles `POST /api/auth/register` (Registration Step 1).
 */
async function register(req, res) {
  const { firstName, lastName, email } = req.body;
  const pendingResult = await authService.registerUser({
    firstName,
    lastName,
    email,
  });

  return sendSuccess(
    res,
    200,
    "OTP generated and displayed in the server terminal. Please verify OTP to complete registration.",
    pendingResult
  );
}

/**
 * Handles `POST /api/auth/resend-otp` (Registration OTP Resend).
 */
async function resendOtp(req, res) {
  const { email } = req.body;
  const resendResult = await authService.resendRegistrationOtp({ email });

  return sendSuccess(
    res,
    200,
    "A new OTP has been generated and displayed in the server terminal.",
    resendResult
  );
}

/**
 * Handles `POST /api/auth/verify-otp` (Registration Step 2).
 * Returns the verified user profile and a signed JWT access token.
 */
async function verifyOtp(req, res) {
  const { email, otp } = req.body;
  const authResult = await authService.verifyRegistrationOtp({ email, otp });

  return sendSuccess(
    res,
    201,
    "OTP verified successfully. User has been registered and verified.",
    authResult
  );
}

/**
 * Handles `POST /api/auth/login` (Login Step 1).
 * Sends a fresh 6-digit login OTP to the server terminal for a verified user.
 */
async function login(req, res) {
  const { email } = req.body;
  const loginResult = await authService.requestLoginOtp({ email });

  return sendSuccess(
    res,
    200,
    "Login OTP generated and displayed in the server terminal. Please verify OTP to log in.",
    loginResult
  );
}

/**
 * Handles `POST /api/auth/verify-login-otp` (Login Step 2).
 * Verifies the 6-digit login OTP and returns the user profile + JWT token.
 */
async function verifyLoginOtp(req, res) {
  const { email, otp } = req.body;
  const authResult = await authService.verifyLoginOtp({ email, otp });

  return sendSuccess(res, 200, "Login successful.", authResult);
}

module.exports = {
  register,
  resendOtp,
  verifyOtp,
  login,
  verifyLoginOtp,
};
