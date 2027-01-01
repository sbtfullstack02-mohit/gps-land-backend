/**
 * Generic Yup Validation Middleware Factory
 * ----------------------------------------------------------------------------
 * Eliminates repetitive try/catch validation boilerplate across all modules
 * (DRY & Single Responsibility Principle).
 *
 * Options used:
 * - `abortEarly: false` — Collects ALL field errors at once so the client
 *   receives complete feedback in a single response.
 * - `stripUnknown: true` — Silently drops unexpected extra fields to keep
 *   downstream controllers/services clean and safe.
 */

const AppError = require("../utils/appError");

/**
 * Returns Express middleware that validates `req[source]` against a Yup schema.
 *
 * @param {import("yup").Schema} schema - Compiled Yup schema.
 * @param {"body" | "params" | "query"} [source="body"] - Request property to validate.
 */
function createValidator(schema, source = "body") {
  return async (req, _res, next) => {
    try {
      const target =
        req[source] && typeof req[source] === "object" ? req[source] : {};

      const validated = await schema.validate(target, {
        abortEarly: false,
        stripUnknown: true,
      });

      req[source] = validated;
      return next();
    } catch (error) {
      if (error && error.name === "ValidationError") {
        return next(new AppError("Validation failed.", 400, error.errors));
      }
      return next(error);
    }
  };
}

const validateBody = (schema) => createValidator(schema, "body");
const validateParams = (schema) => createValidator(schema, "params");

module.exports = {
  validateBody,
  validateParams,
};
