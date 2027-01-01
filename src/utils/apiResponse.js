/**
 * Standardized API Response Helpers
 * ----------------------------------------------------------------------------
 * Ensures every API endpoint returns a consistent JSON structure (DRY).
 * Consistent responses make frontend integration, mobile apps, and automated
 * tests significantly easier to build and maintain.
 */

/**
 * Sends a standardized success response.
 *
 * @param {import("express").Response} res - Express response object.
 * @param {number} statusCode - HTTP status code (e.g., 200, 201).
 * @param {string} message - Clear summary describing what succeeded.
 * @param {object|null} [data=null] - Payload returned to the client.
 * @returns {import("express").Response}
 */
function sendSuccess(res, statusCode, message, data = null) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

/**
 * Sends a standardized error response.
 *
 * @param {import("express").Response} res - Express response object.
 * @param {number} statusCode - HTTP status code (e.g., 400, 404, 409, 500).
 * @param {string} message - Clear explanation of what went wrong.
 * @param {Array<string>} [errors=[]] - Optional detailed validation errors.
 * @returns {import("express").Response}
 */
function sendError(res, statusCode, message, errors = []) {
  const payload = {
    success: false,
    message,
  };

  // Only include the `errors` array when there are specific details to show
  if (Array.isArray(errors) && errors.length > 0) {
    payload.errors = errors;
  }

  return res.status(statusCode).json(payload);
}

module.exports = {
  sendSuccess,
  sendError,
};
