/**
 * Error Handling & Not-Found Middlewares
 * ----------------------------------------------------------------------------
 * Centralizes error translation in a single place (DRY & KISS).
 * No matter where an error occurs (validator, controller, service, or Mongoose),
 * it flows here and gets converted into a clean, consistent JSON response.
 */

const AppError = require("../utils/appError");
const { sendError } = require("../utils/apiResponse");
const envConfig = require("../config/env");

/**
 * Catches requests that do not match any defined route and forwards a 404
 * `AppError` to the global error handler below.
 *
 * Express 5 note: Using `app.use(notFoundHandler)` without a path pattern
 * avoids wildcard syntax changes introduced in `path-to-regexp` v8.
 */
function notFoundHandler(req, _res, next) {
  next(
    new AppError(
      `Route not found: ${req.method} ${req.originalUrl}`,
      404
    )
  );
}

/**
 * Global Express error-handling middleware (identified by its 4 parameters).
 * Handles:
 * 1. Custom operational `AppError` instances (400, 404, 409, etc.).
 * 2. MongoDB duplicate key errors (code 11000) in case of concurrent signups.
 * 3. Mongoose schema validation errors.
 * 4. Malformed JSON payloads sent by the client.
 * 5. Any unexpected internal server errors (500).
 */
function globalErrorHandler(err, _req, res, _next) {
  // Handle Multer upload errors (e.g., file exceeds 10 MB limit)
  if (err.code === "LIMIT_FILE_SIZE") {
    return sendError(res, 400, "Uploaded image exceeds the 10 MB limit.");
  }

  // Handle malformed JSON request bodies sent with Content-Type: application/json
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return sendError(res, 400, "Invalid JSON payload in request body.");
  }

  // Handle MongoDB unique index conflicts (e.g., two simultaneous requests for same email)
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0] || "field";
    return sendError(
      res,
      409,
      `An account with this ${duplicateField} already exists.`
    );
  }

  // Handle Mongoose validation errors
  if (err.name === "ValidationError") {
    const validationMessages = Object.values(err.errors).map(
      (item) => item.message
    );
    return sendError(res, 400, "Database validation failed.", validationMessages);
  }

  // Handle expected application errors thrown intentionally by our code
  if (err.isOperational) {
    return sendError(res, err.statusCode, err.message, err.errors);
  }

  // Log unexpected errors on the server for debugging
  console.error("[Server Error]", err);

  // Never expose internal error stacks in production responses
  const message =
    envConfig.nodeEnv === "development" && err.message
      ? err.message
      : "An unexpected internal server error occurred.";

  return sendError(res, 500, message);
}

module.exports = {
  notFoundHandler,
  globalErrorHandler,
};
