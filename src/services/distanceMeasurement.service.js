/**
 * Distance Measurement Service (Business Logic Layer)
 * ----------------------------------------------------------------------------
 * Computes `segments` count (`coordinates.length - 1`) and `totalDistance`
 * (`meters`, `ft`, `km`, `mi`), then saves the document directly inside the
 * `distance_measurements` collection under the authenticated `userId`.
 */

const defaultDistanceRepository = require("../repositories/distanceMeasurement.repository");
const defaultUserModel = require("../models/user.model");
const {
  formatTotalDistance,
  formatDistanceMeasurementDocument,
} = require("../utils/geoCalculator");
const AppError = require("../utils/appError");

function createDistanceMeasurementService({
  distanceRepository = defaultDistanceRepository,
  userModel = defaultUserModel,
} = {}) {
  async function createDistanceMeasurement({
    userId,
    name,
    notes,
    coordinates,
    totalDistanceMeters,
  }) {
    const user = await userModel
      .findById(userId)
      .select("_id isVerified")
      .lean()
      .exec();

    if (!user || !user.isVerified) {
      throw new AppError("No verified user found for this access token.", 404);
    }

    const segments = coordinates.length - 1;

    const savedDoc = await distanceRepository.createDistanceMeasurement({
      userId,
      name: name.trim(),
      notes,
      geometry: {
        type: "LineString",
        coordinates,
      },
      segments,
      totalDistance: formatTotalDistance(totalDistanceMeters),
    });

    return formatDistanceMeasurementDocument(savedDoc);
  }

  async function listDistanceMeasurements({ userId }) {
    const docs = await distanceRepository.findDistanceMeasurementsByUser(userId);
    return docs.map(formatDistanceMeasurementDocument);
  }

  async function getDistanceMeasurementById({ id, userId }) {
    const doc = await distanceRepository.findByIdAndUser(id, userId);
    if (!doc) {
      throw new AppError("Distance measurement not found.", 404);
    }
    return formatDistanceMeasurementDocument(doc);
  }

  async function deleteDistanceMeasurement({ id, userId }) {
    const deleted = await distanceRepository.deleteByIdAndUser(id, userId);
    if (!deleted) {
      throw new AppError("Distance measurement not found.", 404);
    }
    return { id: deleted._id };
  }

  return {
    createDistanceMeasurement,
    listDistanceMeasurements,
    getDistanceMeasurementById,
    deleteDistanceMeasurement,
  };
}

const distanceMeasurementService = createDistanceMeasurementService();

module.exports = {
  ...distanceMeasurementService,
  createDistanceMeasurementService,
};
