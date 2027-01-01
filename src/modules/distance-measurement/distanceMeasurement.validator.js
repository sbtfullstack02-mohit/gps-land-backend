/**
 * Distance Measurement Request Validators (Yup)
 * ----------------------------------------------------------------------------
 * Declarative Yup schemas for `/api/distance-measurements`.
 * Reuses `notesSchema`, `coordinatePairSchema`, and `validateMeasurementIdParam`
 * from `areaMeasurement.validator.js` (DRY).
 */

const yup = require("yup");
const { validateBody } = require("../../middlewares/validate.middleware");
const {
  notesSchema,
  coordinatePairSchema,
  validateMeasurementIdParam,
} = require("../area-measurement/areaMeasurement.validator");

const createDistanceMeasurementSchema = yup.object({
  name: yup
    .string()
    .transform((val) => (typeof val === "string" ? val.trim() : val))
    .required("Distance name is required.")
    .min(2, "Distance name must be at least 2 characters long.")
    .max(100, "Distance name cannot exceed 100 characters."),
  notes: notesSchema,
  coordinates: yup
    .array()
    .of(coordinatePairSchema)
    .required("coordinates are required.")
    .min(2, "At least 2 [lng, lat] coordinates are required to measure distance."),
  totalDistanceMeters: yup
    .number()
    .typeError("totalDistanceMeters must be a valid number.")
    .required("totalDistanceMeters is required.")
    .min(0, "totalDistanceMeters must be a non-negative number."),
});

module.exports = {
  validateCreateDistanceMeasurementRequest: validateBody(
    createDistanceMeasurementSchema
  ),
  validateMeasurementIdParam,
};
