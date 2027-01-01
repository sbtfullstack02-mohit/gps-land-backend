/**
 * Token Generator Utility
 * ----------------------------------------------------------------------------
 * Reusable helper for generating numeric verification/registration tokens.
 * Following the Single Responsibility Principle and DRY, token generation
 * lives here so any future feature (resend token, password reset OTP, etc.)
 * can reuse the exact same tested function.
 */

const crypto = require("crypto");

/**
 * Generates a dummy numeric token with a fixed number of digits.
 *
 * Uses Node's built-in `crypto.randomInt` instead of `Math.random()` so the
 * generated value is uniformly distributed and cryptographically safe.
 * The lower bound starts at `10^(digits - 1)` (e.g., 1000 for 4 digits)
 * so the resulting token never drops digits due to leading zeros when
 * displayed or tested manually.
 *
 * @param {number} [digits=4] - Number of digits required in the token.
 * @returns {string} Numeric token string (e.g., "4829").
 */
function generateNumericToken(digits = 4) {
  if (!Number.isInteger(digits) || digits < 1 || digits > 10) {
    throw new Error("Token digit length must be an integer between 1 and 10.");
  }

  const min = Math.pow(10, digits - 1);
  const max = Math.pow(10, digits); // `crypto.randomInt` upper bound is exclusive

  return crypto.randomInt(min, max).toString();
}

module.exports = {
  generateNumericToken,
};
