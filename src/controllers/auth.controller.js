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
 * Handles `POST /api/auth/register` (Step 1).
 * Does NOT save the user in MongoDB yet. Generates a dummy 6-digit OTP,
 * prints it in the terminal, and stores registration data temporarily.
 */
async function register(req, res) {
  const { firstName, lastName, email } = req.body;

  const pendingResult = await authService.registerUser({
    firstName,
    lastName,
    email,
  });

  // HTTP 200 OK because the user record has not been created in MongoDB yet
  return sendSuccess(
    res,
    200,
    "OTP generated and displayed in the server terminal. Please verify OTP to complete registration.",
    pendingResult
  );
}

/**
 * Handles `POST /api/auth/resend-otp`.
 * Invalidates the previous OTP, enforces cooldown & resend limits, generates
 * a new 6-digit OTP, and prints it in the server terminal.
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
 * Handles `POST /api/auth/verify-otp` (Step 2).
 * Verifies the submitted 6-digit OTP and ONLY THEN stores the user in MongoDB.
 */
async function verifyOtp(req, res) {
  const { email, otp } = req.body;

  const savedUser = await authService.verifyRegistrationOtp({
    email,
    otp,
  });

  // HTTP 201 Created because the verified user is now saved in MongoDB
  return sendSuccess(
    res,
    201,
    "OTP verified successfully. User has been registered and saved to the database.",
    { user: savedUser }
  );
}

module.exports = {
  register,
  resendOtp,
  verifyOtp,
};
