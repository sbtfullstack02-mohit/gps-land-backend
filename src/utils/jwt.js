/**
 * JWT Utility Helper
 * ----------------------------------------------------------------------------
 * Centralizes signing and verifying JSON Web Tokens (DRY & SRP).
 * Keeps token configuration (`jwtSecret`, `jwtExpiresIn`) inside one module so
 * auth services and middleware never duplicate JWT logic.
 */

const jwt = require("jsonwebtoken");
const envConfig = require("../config/env");

/**
 * Signs an access token for a verified user.
 *
 * @param {object} user - User object containing `id` (or `_id`) and `email`.
 * @returns {string} Signed JWT access token.
 */
function signAccessToken(user) {
  const userId = String(user.id || user._id);

  return jwt.sign(
    {
      sub: userId,
      email: user.email,
    },
    envConfig.jwtSecret,
    {
      expiresIn: envConfig.jwtExpiresIn,
    }
  );
}

/**
 * Verifies a JWT access token and returns its decoded payload.
 * Throws a `JsonWebTokenError` or `TokenExpiredError` if invalid/expired.
 *
 * @param {string} token - Raw JWT string (without the "Bearer " prefix).
 * @returns {{ sub: string, email: string, iat: number, exp: number }}
 */
function verifyAccessToken(token) {
  return jwt.verify(token, envConfig.jwtSecret);
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
};
