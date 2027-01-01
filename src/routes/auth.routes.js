/**
 * Authentication Routes
 * ----------------------------------------------------------------------------
 * Defines all HTTP endpoints under `/api/auth`.
 * Each route chains its request validation middleware before its controller.
 */

const express = require("express");
const authController = require("../controllers/auth.controller");
const {
  validateRegisterRequest,
  validateResendOtpRequest,
  validateVerifyOtpRequest,
} = require("../validators/auth.validator");

const router = express.Router();

/**
 * @route   POST /api/auth/register
 * @desc    Step 1: Validate registration fields, generate a dummy 6-digit OTP,
 *          and print it in the terminal (does NOT store in MongoDB yet).
 * @access  Public
 */
router.post("/register", validateRegisterRequest, authController.register);

/**
 * @route   POST /api/auth/resend-otp
 * @desc    Invalidate previous OTP and generate a fresh 6-digit OTP
 *          (subject to 30s cooldown and max 3 resends).
 * @access  Public
 */
router.post("/resend-otp", validateResendOtpRequest, authController.resendOtp);

/**
 * @route   POST /api/auth/verify-otp
 * @desc    Step 2: Verify the 6-digit OTP and permanently store the user in MongoDB.
 * @access  Public
 */
router.post("/verify-otp", validateVerifyOtpRequest, authController.verifyOtp);

module.exports = router;
