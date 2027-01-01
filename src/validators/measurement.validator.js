/**
 * Measurement Request Validators
 * ----------------------------------------------------------------------------
 * - `POST /api/measurements/calculate` validates raw `{ lat, lng }` points.
 * - `POST /api/measurements` validates frontend-calculated values directly
 *   (`name`, `coordinates` as `[lng, lat]` ring, `center`, `perimeterMeters`,
 *   `areaSqMeters`).
 *
 * Owner `userId` is always read from the verified JWT token (`req.user.id`).
 */

const mongoose = require("mongoose");
const AppError = require("../utils/appError");

/**
 * Checks whether a value is a valid 24-character hex MongoDB ObjectId.
 */
function isValidObjectId(value) {
  return typeof value === "string" && mongoose.Types.ObjectId.isValid(value);
}

/**
 * Validates finite latitude (-90..90) and longitude (-180..180) values.
 */
function isValidLat(value) {
  return Number.isFinite(value) && value >= -90 && value <= 90;
}

function isValidLng(value) {
  return Number.isFinite(value) && value >= -180 && value <= 180;
}

/**
 * Validates GeoJSON-style `[lng, lat]` coordinate array sent by the frontend.
 * Automatically closes the ring if the first and last pairs are not equal.
 */
function validateGeoCoordinates(rawCoords, errors) {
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

  // Strip optional repeated closing point to count unique corners
  const first = sanitized[0];
  const last = sanitized[sanitized.length - 1];
  const isClosed =
    sanitized.length >= 2 && first[0] === last[0] && first[1] === last[1];
  const uniqueCount = isClosed ? sanitized.length - 1 : sanitized.length;

  if (uniqueCount < 3) {
    errors.push("At least 3 unique [lng, lat] coordinates are required.");
    return [];
  }

  // Auto-close polygon ring for MongoDB GeoJSON `2dsphere` index
  if (!isClosed) {
    sanitized.push([first[0], first[1]]);
  }

  return sanitized;
}

/**
 * Validates optional string field inside `notes` (DRY).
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
 * Returns normalized empty-string defaults when omitted or null.
 */
function validateNotesObject(rawNotes, errors) {
  if (rawNotes === undefined || rawNotes === null) {
    return { ownerName: "", surveyNumber: "", text: "" };
  }

  if (typeof rawNotes !== "object" || Array.isArray(rawNotes)) {
    errors.push("notes must be an object containing optional ownerName, surveyNumber, and text.");
    return { ownerName: "", surveyNumber: "", text: "" };
  }

  return {
    ownerName: validateOptionalString(rawNotes.ownerName, "notes.ownerName", 100, errors),
    surveyNumber: validateOptionalString(rawNotes.surveyNumber, "notes.surveyNumber", 100, errors),
    text: validateOptionalString(rawNotes.text, "notes.text", 500, errors),
  };
}

/**
 * Validates `POST /api/measurements` (save frontend-calculated values directly).
 *
 * Expected body:
 * {
 *   "name": "Area 1",
 *   "notes": { "ownerName": "Ramesh", "surveyNumber": "SR-104", "text": "..." }, // optional
 *   "coordinates": [[100.8727, 12.8886], ...],
 *   "center": { "lat": 12.889, "lng": 100.873 },
 *   "perimeterMeters": 307.98,
 *   "areaSqMeters": 5785.35
 * }
 */
function validateCreateMeasurementRequest(req, _res, next) {
  const errors = [];
  const body = req.body && typeof req.body === "object" ? req.body : {};

  // 1. Validate area name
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

  // 2. Validate optional nested notes object
  const notes = validateNotesObject(body.notes, errors);

  // 3. Validate [lng, lat] polygon ring
  const coordinates = validateGeoCoordinates(body.coordinates, errors);

  // 4. Validate center { lat, lng }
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

  // 5. Validate perimeterMeters & areaSqMeters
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
    notes,
    coordinates,
    center,
    perimeterMeters,
    areaSqMeters,
  };

  return next();
}

/**
 * Validates `:id` route parameter on GET/DELETE `/api/measurements/:id`.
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
  validateCreateMeasurementRequest,
  validateMeasurementIdParam,
};
