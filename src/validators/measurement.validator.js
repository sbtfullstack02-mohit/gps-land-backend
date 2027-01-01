/**
 * Measurement Request Validators (Land Area)
 * ----------------------------------------------------------------------------
 * Validates `POST /api/measurements` payloads and exports reusable helpers
 * (`isValidLat`, `isValidLng`, `validateNotesObject`, `validateMeasurementIdParam`)
 * so the Distance Measurements validator stays DRY.
 */

const mongoose = require("mongoose");
const AppError = require("../utils/appError");
const { AREA_UNITS } = require("../models/measurement.model");

function isValidObjectId(value) {
  return typeof value === "string" && mongoose.Types.ObjectId.isValid(value);
}

function isValidLat(value) {
  return Number.isFinite(value) && value >= -90 && value <= 90;
}

function isValidLng(value) {
  return Number.isFinite(value) && value >= -180 && value <= 180;
}

/**
 * Validates optional string field inside `notes`.
 */
function validateOptionalString(value, fieldLabel, maxLength, errors) {
  if (value === undefined || value === null) {
    return "";
  }
  if (typeof value !== "string") {
    errors.push(`${fieldLabel} must be a string.`);
    return "";
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    errors.push(`${fieldLabel} cannot exceed ${maxLength} characters.`);
  }
  return trimmed;
}

/**
 * Validates the optional `notes` object (`ownerName`, `surveyNumber`, `text`).
 */
function validateNotesObject(rawNotes, errors) {
  if (rawNotes === undefined || rawNotes === null) {
    return { ownerName: "", surveyNumber: "", text: "" };
  }

  if (typeof rawNotes !== "object" || Array.isArray(rawNotes)) {
    errors.push(
      "notes must be an object containing optional ownerName, surveyNumber, and text."
    );
    return { ownerName: "", surveyNumber: "", text: "" };
  }

  return {
    ownerName: validateOptionalString(rawNotes.ownerName, "notes.ownerName", 100, errors),
    surveyNumber: validateOptionalString(rawNotes.surveyNumber, "notes.surveyNumber", 100, errors),
    text: validateOptionalString(rawNotes.text, "notes.text", 500, errors),
  };
}

/**
 * Validates GeoJSON-style `[lng, lat]` polygon coordinate array.
 * Automatically closes the ring if the first and last pairs are not equal.
 */
function validatePolygonCoordinates(rawCoords, errors) {
  if (!Array.isArray(rawCoords)) {
    errors.push("coordinates must be an array of [lng, lat] pairs.");
    return [];
  }

  const sanitized = [];
  rawCoords.forEach((pair, index) => {
    if (!Array.isArray(pair) || pair.length !== 2) {
      errors.push(`coordinates[${index}] must be a [lng, lat] array of 2 numbers.`);
      return;
    }

    const lng = Number(pair[0]);
    const lat = Number(pair[1]);

    if (!isValidLng(lng)) {
      errors.push(`coordinates[${index}] has an invalid longitude (-180 to 180).`);
      return;
    }
    if (!isValidLat(lat)) {
      errors.push(`coordinates[${index}] has an invalid latitude (-90 to 90).`);
      return;
    }

    sanitized.push([lng, lat]);
  });

  if (errors.length > 0) {
    return [];
  }

  const first = sanitized[0];
  const last = sanitized[sanitized.length - 1];
  const isClosed =
    sanitized.length >= 2 && first[0] === last[0] && first[1] === last[1];
  const uniqueCount = isClosed ? sanitized.length - 1 : sanitized.length;

  if (uniqueCount < 3) {
    errors.push("At least 3 unique [lng, lat] coordinates are required.");
    return [];
  }

  if (!isClosed) {
    sanitized.push([first[0], first[1]]);
  }

  return sanitized;
}

/**
 * Validates `POST /api/measurements` request body.
 */
function validateCreateMeasurementRequest(req, _res, next) {
  const errors = [];
  const body = req.body && typeof req.body === "object" ? req.body : {};

  // 1. Name (required)
  let name = "";
  if (typeof body.name !== "string" || body.name.trim().length === 0) {
    errors.push("Area name is required.");
  } else {
    name = body.name.trim();
    if (name.length < 2) {
      errors.push("Area name must be at least 2 characters long.");
    } else if (name.length > 100) {
      errors.push("Area name cannot exceed 100 characters.");
    }
  }

  // 2. Mode (optional; defaults to "tap_points"; "walk_gps" is pending)
  let mode = "tap_points";
  if (body.mode !== undefined && body.mode !== null) {
    if (body.mode === "walk_gps") {
      errors.push(
        "walk_gps mode is currently pending and not yet available. Please use tap_points."
      );
    } else if (body.mode !== "tap_points") {
      errors.push('mode must be "tap_points" (walk_gps is pending).');
    } else {
      mode = body.mode;
    }
  }

  // 3. Preferred display unit (optional; defaults to "sqMeters")
  let preferredUnit = "sqMeters";
  if (body.preferredUnit !== undefined && body.preferredUnit !== null) {
    if (!AREA_UNITS.includes(body.preferredUnit)) {
      errors.push(`preferredUnit must be one of: ${AREA_UNITS.join(", ")}.`);
    } else {
      preferredUnit = body.preferredUnit;
    }
  }

  // 4. Optional nested notes object
  const notes = validateNotesObject(body.notes, errors);

  // 5. Polygon [lng, lat] ring
  const coordinates = validatePolygonCoordinates(body.coordinates, errors);

  // 6. Center { lat, lng }
  let center = null;
  if (!body.center || typeof body.center !== "object") {
    errors.push("center must be an object containing lat and lng.");
  } else {
    const lat = Number(body.center.lat);
    const lng = Number(body.center.lng);
    if (!isValidLat(lat) || !isValidLng(lng)) {
      errors.push("center must have valid numeric lat (-90..90) and lng (-180..180).");
    } else {
      center = { lat, lng };
    }
  }

  // 7. perimeterMeters & areaSqMeters
  const perimeterMeters = Number(body.perimeterMeters);
  if (
    body.perimeterMeters === undefined ||
    body.perimeterMeters === null ||
    !Number.isFinite(perimeterMeters) ||
    perimeterMeters < 0
  ) {
    errors.push("perimeterMeters must be a valid non-negative number.");
  }

  const areaSqMeters = Number(body.areaSqMeters);
  if (
    body.areaSqMeters === undefined ||
    body.areaSqMeters === null ||
    !Number.isFinite(areaSqMeters) ||
    areaSqMeters < 0
  ) {
    errors.push("areaSqMeters must be a valid non-negative number.");
  }

  if (errors.length > 0) {
    return next(new AppError("Validation failed.", 400, errors));
  }

  req.body = {
    name,
    mode,
    preferredUnit,
    notes,
    coordinates,
    center,
    perimeterMeters,
    areaSqMeters,
  };

  return next();
}

/**
 * Validates `:id` route parameter on GET/DELETE endpoints.
 */
function validateMeasurementIdParam(req, _res, next) {
  if (!isValidObjectId(req.params.id)) {
    return next(
      new AppError("Validation failed.", 400, [
        "Measurement id must be a valid MongoDB ObjectId.",
      ])
    );
  }
  return next();
}

module.exports = {
  isValidLat,
  isValidLng,
  validateNotesObject,
  validateCreateMeasurementRequest,
  validateMeasurementIdParam,
};
