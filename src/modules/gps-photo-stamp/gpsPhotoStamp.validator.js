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
    .date()
    .typeError("capturedAt must be a valid ISO date/timestamp.")
    .default(() => new Date()),
});

module.exports = {
  validateCreatePhotoStampRequest: validateBody(createPhotoStampSchema),
  validatePhotoStampIdParam: validateMeasurementIdParam,
};
