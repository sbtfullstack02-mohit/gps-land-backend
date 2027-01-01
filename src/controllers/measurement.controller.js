/**
 * Measurement Controller (HTTP Presentation Layer)
 * ----------------------------------------------------------------------------
 * Reads the authenticated owner ID strictly from `req.user.id` (attached by
 * `requireAuth` JWT middleware) so users can only manage their own plots.
 */

const measurementService = require("../services/measurement.service");
const { sendSuccess } = require("../utils/apiResponse");

/**
 * Handles `POST /api/measurements` (protected — saves area plot under `req.user.id`).
 */
async function create(req, res) {
  const {
    name,
    mode,
    preferredUnit,
    notes,
    coordinates,
    center,
    perimeterMeters,
    areaSqMeters,
  } = req.body;
  const measurement = await measurementService.createMeasurement({
    userId: req.user.id,
    name,
    mode,
    preferredUnit,
    notes,
    coordinates,
    center,
    perimeterMeters,
    areaSqMeters,
  });

  return sendSuccess(res, 201, "Measurement saved successfully.", {
    measurement,
  });
}

/**
 * Handles `GET /api/measurements` (protected — returns ONLY `req.user.id`'s plots).
 */
async function list(req, res) {
  const measurements = await measurementService.listMeasurements({
    userId: req.user.id,
  });

  return sendSuccess(res, 200, "Measurements fetched successfully.", {
    count: measurements.length,
    measurements,
  });
}

/**
 * Handles `GET /api/measurements/:id` (protected — owner-only).
 */
async function getById(req, res) {
  const measurement = await measurementService.getMeasurementById({
    id: req.params.id,
    userId: req.user.id,
  });

  return sendSuccess(res, 200, "Measurement fetched successfully.", {
    measurement,
  });
}

/**
 * Handles `DELETE /api/measurements/:id` (protected — owner-only).
 */
async function remove(req, res) {
  const deleted = await measurementService.deleteMeasurement({
    id: req.params.id,
    userId: req.user.id,
  });

  return sendSuccess(res, 200, "Measurement deleted successfully.", deleted);
}

module.exports = {
  create,
  list,
  getById,
  remove,
};
