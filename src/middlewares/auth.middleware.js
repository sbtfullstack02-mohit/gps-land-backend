/**
 * Authentication Middleware (JWT Bearer Token Verification)
 * ----------------------------------------------------------------------------
 * Protects private endpoints by verifying the `Authorization: Bearer <token>`
 * header and attaching the authenticated user's identity to `req.user`.
 *
 * Once attached, controllers/services read `req.user.id` instead of trusting
 * a `userId` sent in the request body or query string — guaranteeing that
 * User A can NEVER access or modify User B's data.
 */

const { verifyAccessToken } = require("../utils/jwt");
const AppError = require("../utils/appError");

/**
 * Express middleware requiring a valid Bearer JWT access token.
 */
function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(
      new AppError(
        "Authentication required. Please provide a valid Bearer token.",
        401
      )
    );
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(
      new AppError(
        "Authentication required. Please provide a valid Bearer token.",
        401
      )
    );
  }

  try {
    const payload = verifyAccessToken(token);

    req.user = {
      id: payload.sub,
      email: payload.email,
    };

    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return next(
        new AppError("Access token has expired. Please log in again.", 401)
      );
    }

    return next(
      new AppError("Invalid access token. Please log in again.", 401)
    );
  }
}

module.exports = {
  requireAuth,
};
