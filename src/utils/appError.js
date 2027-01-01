/**
 * Custom Application Error Class
 * ----------------------------------------------------------------------------
 * Extends the native JavaScript `Error` class to attach an HTTP status code
 * and an `isOperational` flag.
 *
 * Why this matters:
 * - Operational errors are expected failures (e.g., invalid input, duplicate
 *   email, resource not found) whose messages are safe to send to clients.
 * - Unexpected programming bugs lack `isOperational = true`, allowing the
 *   global error middleware to hide sensitive internal details in production.
 */
class AppError extends Error {
  /**
   * @param {string} message - Human-readable error message for the client.
   * @param {number} [statusCode=500] - Appropriate HTTP status code.
   * @param {Array<string>} [errors=[]] - Optional list of field-level validation issues.
   */
  constructor(message, statusCode = 500, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;

    // Captures a clean stack trace excluding this constructor frame
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
