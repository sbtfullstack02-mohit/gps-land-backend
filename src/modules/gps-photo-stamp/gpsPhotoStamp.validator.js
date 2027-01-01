/**
 * GPS Photo Stamp Request Validators (Yup)
 * ----------------------------------------------------------------------------
 * Validates `stampStyle` (default: `"classic_bar"`) and optional `capturedAt`
 * timestamp. Reuses `validateMeasurementIdParam` for ObjectId `:id` checks.
 */

const yup = require("yup");
const { validateBody } = require("../../middlewares/validate.middleware");
const {
  validateMeasurementIdParam,
} = require("../area-measurement/areaMeasurement.validator");
const { STAMP_STYLES, DEFAULT_STAMP_STYLE } = require("./gpsPhotoStamp.model");

const createPhotoStampSchema = yup.object({
  stampStyle: yup
    .string()
    .transform((val) => {
      if (typeof val !== "string") return val;
      const trimmed = val.trim();
      return trimmed.length === 0 ? undefined : trimmed;
    })
    .oneOf(STAMP_STYLES, `stampStyle must be one of: ${STAMP_STYLES.join(", ")}.`)
    .default(DEFAULT_STAMP_STYLE),
  capturedAt: yup
    .number()
    .transform((val, originalValue) => {
      if (originalValue === "" || originalValue === null || originalValue === undefined) {
        return undefined;
      }
      if (typeof originalValue === "string" && !/^\d+$/.test(originalValue.trim())) {
        const parsed = new Date(originalValue).getTime();
        return Number.isFinite(parsed) ? parsed : NaN;
      }
      return val;
    })
    .typeError("capturedAt must be a valid Unix timestamp (milliseconds).")
    .integer("capturedAt must be an integer Unix timestamp (milliseconds).")
    .min(0, "capturedAt must be a non-negative Unix timestamp.")
    .default(() => Date.now()),
});

module.exports = {
  validateCreatePhotoStampRequest: validateBody(createPhotoStampSchema),
  validatePhotoStampIdParam: validateMeasurementIdParam,
};
