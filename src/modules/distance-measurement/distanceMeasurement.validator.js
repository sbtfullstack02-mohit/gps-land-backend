/**
 * Distance Measurement Request Validators
 * ----------------------------------------------------------------------------
 * Reuses shared helpers from `measurement.validator.js` (DRY) to validate
 * coordinates, optional `notes`, and ObjectId params for LineString paths.
 */

const AppError = require("../../utils/appError");
const {
  isValidLat,
  isValidLng,
  validateNotesObject,
  validateMeasurementIdParam,
} = require("../area-measurement/areaMeasurement.validator");

/**
 * Validates GeoJSON LineString `[lng, lat]` coordinates (minimum 2 points).
 */
function validateLineCoordinates(rawCoords, errors) {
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

  if (sanitized.length < 2) {
    errors.push("At least 2 [lng, lat] coordinates are required to measure distance.");
    return [];
  }

  return sanitized;
}

/**
 * Validates `POST /api/distance-measurements` request body.
 */
function validateCreateDistanceMeasurementRequest(req, _res, next) {
  const errors = [];
  const body = req.body && typeof req.body === "object" ? req.body : {};

  let name = "";
  if (typeof body.name !== "string" || body.name.trim().length === 0) {
    errors.push("Distance name is required.");
  } else {
    name = body.name.trim();
    if (name.length < 2) {
      errors.push("Distance name must be at least 2 characters long.");
    } else if (name.length > 100) {
      errors.push("Distance name cannot exceed 100 characters.");
    }
  }

  const notes = validateNotesObject(body.notes, errors);
  const coordinates = validateLineCoordinates(body.coordinates, errors);

  const totalDistanceMeters = Number(body.totalDistanceMeters);
  if (
    body.totalDistanceMeters === undefined ||
    body.totalDistanceMeters === null ||
    !Number.isFinite(totalDistanceMeters) ||
    totalDistanceMeters < 0
  ) {
    errors.push("totalDistanceMeters must be a valid non-negative number.");
  }

  if (errors.length > 0) {
    return next(new AppError("Validation failed.", 400, errors));
  }

  req.body = {
    name,
    notes,
    coordinates,
    totalDistanceMeters,
  };

  return next();
}

module.exports = {
  validateCreateDistanceMeasurementRequest,
  validateMeasurementIdParam,
};
