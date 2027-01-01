/**
 * Authentication Request Validators (Yup)
 * ----------------------------------------------------------------------------
 * Declarative Yup schemas for all `/api/auth` endpoints.
 * Shared field schemas (`nameSchema`, `emailSchema`, `otpSchema`) follow DRY.
 */

const yup = require("yup");
const { validateBody } = require("../../middlewares/validate.middleware");

/**
 * Reusable name field schema used by both `firstName` and `lastName`.
 */
const createNameSchema = (label) =>
  yup
    .string()
    .transform((val) => {
      if (typeof val !== "string") return val;
      const trimmed = val.trim();
      return trimmed.length === 0 ? undefined : trimmed;
    })
    .required(`${label} is required.`)
    .min(2, `${label} must be at least 2 characters long.`)
    .max(50, `${label} cannot exceed 50 characters.`);

/**
 * Reusable normalized email schema (trimmed + lowercased).
 */
const emailSchema = yup
  .string()
  .transform((val) => (typeof val === "string" ? val.trim().toLowerCase() : val))
  .required("Email address is required.")
  .email("Please provide a valid email address.");

/**
 * Reusable 6-digit OTP schema (accepts string or number and normalizes to string).
 */
const otpSchema = yup
  .string()
  .transform((val, originalValue) => {
    if (typeof originalValue === "number") return String(originalValue);
    return typeof val === "string" ? val.trim() : val;
  })
  .required("OTP is required.")
  .matches(/^\d{6}$/, "OTP must be a valid 6-digit number.");

const registerSchema = yup.object({
  firstName: createNameSchema("First name"),
  lastName: createNameSchema("Last name"),
  email: emailSchema,
});

const resendOtpSchema = yup.object({
  email: emailSchema,
});

const verifyOtpSchema = yup.object({
  email: emailSchema,
  otp: otpSchema,
});

module.exports = {
  validateRegisterRequest: validateBody(registerSchema),
  validateResendOtpRequest: validateBody(resendOtpSchema),
  validateVerifyOtpRequest: validateBody(verifyOtpSchema),
};
