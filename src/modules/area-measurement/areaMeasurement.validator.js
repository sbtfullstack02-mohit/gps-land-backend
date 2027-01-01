/**
 * Land Area Measurement Request Validators (Yup)
 * ----------------------------------------------------------------------------
 * Declarative Yup schemas for `/api/measurements`.
 * Exports shared schemas (`notesSchema`, `coordinatePairSchema`,
 * `validateMeasurementIdParam`) so the Distance Measurements module reuses
 * them cleanly (DRY).
 */

const yup = require("yup");
const mongoose = require("mongoose");
const {
  validateBody,
  validateParams,
} = require("../../middlewares/validate.middleware");
const { AREA_UNITS } = require("./areaMeasurement.model");

/**
 * Optional nested `notes` object schema (`ownerName`, `surveyNumber`, `text`).
 */
const notesSchema = yup
  .object({
    ownerName: yup
      .string()
      .transform((val) => (val == null ? "" : String(val).trim()))
      .max(100, "notes.ownerName cannot exceed 100 characters.")
      .default(""),
    surveyNumber: yup
      .string()
      .transform((val) => (val == null ? "" : String(val).trim()))
      .max(100, "notes.surveyNumber cannot exceed 100 characters.")
      .default(""),
    text: yup
      .string()
      .transform((val) => (val == null ? "" : String(val).trim()))
      .max(500, "notes.text cannot exceed 500 characters.")
      .default(""),
  })
  .default({ ownerName: "", surveyNumber: "", text: "" });

/**
 * Single GeoJSON coordinate pair `[lng, lat]`.
 */
const coordinatePairSchema = yup
  .array()
  .of(yup.number().typeError("Coordinate values must be numbers.").required())
  .length(2, "Each coordinate must be a [lng, lat] pair of 2 numbers.")
  .test(
    "valid-lng-lat-range",
    "Each coordinate must have longitude (-180..180) and latitude (-90..90).",
    (pair) => {
      if (!Array.isArray(pair) || pair.length !== 2) return true;
      const [lng, lat] = pair;
      return (
        Number.isFinite(lng) &&
        lng >= -180 &&
        lng <= 180 &&
        Number.isFinite(lat) &&
        lat >= -90 &&
        lat <= 90
      );
    }
  );

/**
 * Closed GeoJSON Polygon ring (`>= 3` unique corners, auto-closed if needed).
 */
const polygonCoordinatesSchema = yup
  .array()
  .of(coordinatePairSchema)
  .required("coordinates are required.")
  .test(
    "min-3-unique-corners",
    "At least 3 unique [lng, lat] coordinates are required.",
    (coords) => {
      if (!Array.isArray(coords) || coords.length === 0) return false;
      const first = coords[0];
      const last = coords[coords.length - 1];
      if (!Array.isArray(first) || !Array.isArray(last)) return false;
      const isClosed =
        coords.length >= 2 && first[0] === last[0] && first[1] === last[1];
      return (isClosed ? coords.length - 1 : coords.length) >= 3;
    }
  )
  .transform((coords) => {
    if (!Array.isArray(coords) || coords.length < 3) return coords;
    const first = coords[0];
    const last = coords[coords.length - 1];
    if (
      Array.isArray(first) &&
      Array.isArray(last) &&
      (first[0] !== last[0] || first[1] !== last[1])
    ) {
      return [...coords, [first[0], first[1]]];
    }
    return coords;
  });

/**
 * Shared MongoDB ObjectId param schema for `GET / DELETE /:id`.
 */
const idParamSchema = yup.object({
  id: yup
    .string()
    .required("Measurement id is required.")
    .test(
      "valid-object-id",
      "Measurement id must be a valid MongoDB ObjectId.",
      (value) => typeof value === "string" && mongoose.Types.ObjectId.isValid(value)
    ),
});

/**
 * Schema for `POST /api/measurements`.
 */
const createMeasurementSchema = yup.object({
  name: yup
    .string()
    .transform((val) => (typeof val === "string" ? val.trim() : val))
    .required("Area name is required.")
    .min(2, "Area name must be at least 2 characters long.")
    .max(100, "Area name cannot exceed 100 characters."),
  mode: yup
    .string()
    .default("tap_points")
    .test(
      "valid-mode",
      'walk_gps mode is currently pending and not yet available. Please use "tap_points".',
      (value) => value === "tap_points"
    ),
  preferredUnit: yup
    .string()
    .oneOf(AREA_UNITS, `preferredUnit must be one of: ${AREA_UNITS.join(", ")}.`)
    .default("sqMeters"),
  notes: notesSchema,
  coordinates: polygonCoordinatesSchema,
  center: yup
    .object({
      lat: yup
        .number()
        .typeError("center.lat must be a number.")
        .required("center.lat is required.")
        .min(-90, "center.lat must be between -90 and 90.")
        .max(90, "center.lat must be between -90 and 90."),
      lng: yup
        .number()
        .typeError("center.lng must be a number.")
        .required("center.lng is required.")
        .min(-180, "center.lng must be between -180 and 180.")
        .max(180, "center.lng must be between -180 and 180."),
    })
    .required("center is required."),
  perimeterMeters: yup
    .number()
    .typeError("perimeterMeters must be a valid number.")
    .required("perimeterMeters is required.")
    .min(0, "perimeterMeters must be a non-negative number."),
  areaSqMeters: yup
    .number()
    .typeError("areaSqMeters must be a valid number.")
    .required("areaSqMeters is required.")
    .min(0, "areaSqMeters must be a non-negative number."),
});

module.exports = {
  notesSchema,
  coordinatePairSchema,
  validateCreateMeasurementRequest: validateBody(createMeasurementSchema),
  validateMeasurementIdParam: validateParams(idParamSchema),
};
