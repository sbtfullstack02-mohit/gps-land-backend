/**
 * Authentication Routes
 * ----------------------------------------------------------------------------
 * Defines all HTTP endpoints under `/api/auth`.
 * Reuses shared validation middlewares across registration and login (DRY).
 */

const express = require("express");
const authController = require("../controllers/auth.controller");
const {
  validateRegisterRequest,
  validateResendOtpRequest,
  validateVerifyOtpRequest,
} = require("../validators/auth.validator");

const router = express.Router();

// --- Registration OTP Flow ---

/**
 * @route   POST /api/auth/register
 * @desc    Step 1: Save unverified user + 6-digit OTP in `users`, print in terminal.
 * @access  Public
 */
router.post("/register", validateRegisterRequest, authController.register);

/**
 * @route   POST /api/auth/resend-otp
 * @desc    Regenerate registration OTP (30s cooldown, max 3 resends).
 * @access  Public
 */
router.post("/resend-otp", validateResendOtpRequest, authController.resendOtp);

/**
 * @route   POST /api/auth/verify-otp
 * @desc    Step 2: Verify registration OTP and mark user `isVerified: true`.
 * @access  Public
 */
router.post("/verify-otp", validateVerifyOtpRequest, authController.verifyOtp);

// --- Login OTP Flow ---

/**
 * @route   POST /api/auth/login
 * @desc    Step 1: Generate a fresh 6-digit login OTP for a verified email and print in terminal.
 * @access  Public
 */
router.post("/login", validateResendOtpRequest, authController.login);

/**
 * @route   POST /api/auth/verify-login-otp
 * @desc    Step 2: Verify the 6-digit login OTP and complete login.
 * @access  Public
 */
router.post(
  "/verify-login-otp",
  validateVerifyOtpRequest,
  authController.verifyLoginOtp
);

module.exports = router;
