/**
 * Measurement Service (Land Area Business Logic Layer)
 * ----------------------------------------------------------------------------
 * Computes `segments`, `totalDistance` (`meters`, `ft`, `km`, `mi`), and all
 * 8 `area` units (`sqMeters`, `sqFeet`, `sqYards`, `acres`, `hectares`,
 * `bigha`, `guntha`, `cent`), then stores them directly in MongoDB under the
 * authenticated `userId`.
 */

const defaultMeasurementRepository = require("../repositories/measurement.repository");
const defaultUserModel = require("../models/user.model");
const {
  formatTotalDistance,
  formatArea,
  formatMeasurementDocument,
} = require("../utils/geoCalculator");
const AppError = require("../utils/appError");

function createMeasurementService({
  measurementRepository = defaultMeasurementRepository,
  userModel = defaultUserModel,
} = {}) {
  async function createMeasurement({
    userId,
    name,
    mode,
    preferredUnit,
    notes,
    coordinates,
    center,
    perimeterMeters,
    areaSqMeters,
  }) {
    const user = await userModel
      .findById(userId)
      .select("_id isVerified")
      .lean()
      .exec();

    if (!user || !user.isVerified) {
      throw new AppError("No verified user found for this access token.", 404);
    }

    // Closed GeoJSON ring repeats the first corner at the end, so edge count = length - 1
    const segments = coordinates.length - 1;

    const savedDoc = await measurementRepository.createMeasurement({
      userId,
      name: name.trim(),
      mode,
      preferredUnit,
      notes,
      geometry: {
        type: "Polygon",
        coordinates: [coordinates],
      },
      center,
      segments,
      totalDistance: formatTotalDistance(perimeterMeters),
      area: formatArea(areaSqMeters),
    });

    return formatMeasurementDocument(savedDoc);
  }

  async function listMeasurements({ userId }) {
    const docs = await measurementRepository.findMeasurementsByUser(userId);
    return docs.map(formatMeasurementDocument);
  }

  async function getMeasurementById({ id, userId }) {
    const doc = await measurementRepository.findByIdAndUser(id, userId);
    if (!doc) {
      throw new AppError("Measurement not found.", 404);
    }
    return formatMeasurementDocument(doc);
  }

  async function deleteMeasurement({ id, userId }) {
    const deleted = await measurementRepository.deleteByIdAndUser(id, userId);
    if (!deleted) {
      throw new AppError("Measurement not found.", 404);
    }
    return { id: deleted._id };
  }

  return {
    createMeasurement,
    listMeasurements,
    getMeasurementById,
    deleteMeasurement,
  };
}

const measurementService = createMeasurementService();

module.exports = {
  ...measurementService,
  createMeasurementService,
};
