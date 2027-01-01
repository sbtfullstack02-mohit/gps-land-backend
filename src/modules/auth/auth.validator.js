/**
 * Authentication Request Validators
 * ----------------------------------------------------------------------------
 * Express middleware functions that validate and sanitize incoming HTTP
 * payloads before they reach controllers or services.
 *
 * Shared helpers (`validateNameField`, `validateEmailField`) follow the DRY
 * principle so register, resend-otp, and verify-otp reuse identical checks.
 */

const AppError = require("../../utils/appError");

/**
 * Simple, readable regex to verify standard email format (e.g., name@domain.com).
 */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Strict regex requiring exactly 6 numeric digits for the dummy OTP.
 */
const OTP_REGEX = /^\d{6}$/;

/**
 * Reusable helper to validate a required name field.
 */
function validateNameField(value, fieldLabel, errors) {
  if (typeof value !== "string" || value.trim().length === 0) {
    errors.push(`${fieldLabel} is required.`);
    return "";
  }

  const trimmedValue = value.trim();

  if (trimmedValue.length < 2) {
    errors.push(`${fieldLabel} must be at least 2 characters long.`);
  } else if (trimmedValue.length > 50) {
    errors.push(`${fieldLabel} cannot exceed 50 characters.`);
  }

  return trimmedValue;
}

/**
 * Reusable helper to validate and normalize an email field.
 */
function validateEmailField(value, errors) {
  if (typeof value !== "string" || value.trim().length === 0) {
    errors.push("Email address is required.");
    return "";
  }

  const normalizedEmail = value.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    errors.push("Please provide a valid email address.");
  }

  return normalizedEmail;
}

/**
 * Validates the request body for `POST /api/auth/register`.
 *
 * Expected body:
 * { "firstName": "John", "lastName": "Doe", "email": "john.doe@example.com" }
 */
function validateRegisterRequest(req, _res, next) {
  const errors = [];
  const body = req.body && typeof req.body === "object" ? req.body : {};

  const firstName = validateNameField(body.firstName, "First name", errors);
  const lastName = validateNameField(body.lastName, "Last name", errors);
  const email = validateEmailField(body.email, errors);

  if (errors.length > 0) {
    return next(new AppError("Validation failed.", 400, errors));
  }

  req.body = { firstName, lastName, email };
  return next();
}

/**
 * Validates the request body for `POST /api/auth/resend-otp`.
 *
 * Expected body:
 * { "email": "john.doe@example.com" }
 */
function validateResendOtpRequest(req, _res, next) {
  const errors = [];
  const body = req.body && typeof req.body === "object" ? req.body : {};

  const email = validateEmailField(body.email, errors);

  if (errors.length > 0) {
    return next(new AppError("Validation failed.", 400, errors));
  }

  req.body = { email };
  return next();
}

/**
 * Validates the request body for `POST /api/auth/verify-otp`.
 *
 * Expected body:
 * { "email": "john.doe@example.com", "otp": "482913" }
 */
function validateVerifyOtpRequest(req, _res, next) {
  const errors = [];
  const body = req.body && typeof req.body === "object" ? req.body : {};

  const email = validateEmailField(body.email, errors);

  // Accept numeric or string OTP inputs (e.g., 482913 or "482913") and normalize to string
  const rawOtp = typeof body.otp === "number" ? String(body.otp) : body.otp;

  let otp = "";
  if (typeof rawOtp !== "string" || rawOtp.trim().length === 0) {
    errors.push("OTP is required.");
  } else {
    otp = rawOtp.trim();
    if (!OTP_REGEX.test(otp)) {
      errors.push("OTP must be a valid 6-digit number.");
    }
  }

  if (errors.length > 0) {
    return next(new AppError("Validation failed.", 400, errors));
  }

  req.body = { email, otp };
  return next();
}

module.exports = {
  validateRegisterRequest,
  validateResendOtpRequest,
  validateVerifyOtpRequest,
};
