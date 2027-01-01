/**
 * Distance Measurement Controller (HTTP Presentation Layer)
 * ----------------------------------------------------------------------------
 * Reads owner identity strictly from `req.user.id` (Bearer JWT middleware).
 */

const distanceMeasurementService = require("../services/distanceMeasurement.service");
const { sendSuccess } = require("../utils/apiResponse");

async function create(req, res) {
  const { name, notes, coordinates, totalDistanceMeters } = req.body;
  const distanceMeasurement =
    await distanceMeasurementService.createDistanceMeasurement({
      userId: req.user.id,
      name,
      notes,
      coordinates,
      totalDistanceMeters,
    });

  return sendSuccess(res, 201, "Distance measurement saved successfully.", {
    distanceMeasurement,
  });
}

async function list(req, res) {
  const distanceMeasurements =
    await distanceMeasurementService.listDistanceMeasurements({
      userId: req.user.id,
    });

  return sendSuccess(res, 200, "Distance measurements fetched successfully.", {
    count: distanceMeasurements.length,
    distanceMeasurements,
  });
}

async function getById(req, res) {
  const distanceMeasurement =
    await distanceMeasurementService.getDistanceMeasurementById({
      id: req.params.id,
      userId: req.user.id,
    });

  return sendSuccess(res, 200, "Distance measurement fetched successfully.", {
    distanceMeasurement,
  });
}

async function remove(req, res) {
  const deleted = await distanceMeasurementService.deleteDistanceMeasurement({
    id: req.params.id,
    userId: req.user.id,
  });

  return sendSuccess(
    res,
    200,
    "Distance measurement deleted successfully.",
    deleted
  );
}

module.exports = {
  create,
  list,
  getById,
  remove,
};
