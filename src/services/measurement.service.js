/**
 * Measurement Service (Business Logic Layer)
 * ----------------------------------------------------------------------------
 * Coordinates GPS land measurement calculations and persistence with strict
 * per-user ownership: User A can ONLY access, create, and delete User A's
 * measurements; User B can ONLY access, create, and delete User B's.
 */

const defaultMeasurementRepository = require("../repositories/measurement.repository");
const defaultUserModel = require("../models/user.model");
const { formatMeasurementDocument } = require("../utils/geoCalculator");
const AppError = require("../utils/appError");

/**
 * Factory function creating the measurement service (dependencies injectable).
 */
function createMeasurementService({
  measurementRepository = defaultMeasurementRepository,
  userModel = defaultUserModel,
} = {}) {
  /**
   * Saves frontend-calculated measurement values directly into MongoDB
   * (`name`, optional `notes`, `coordinates`, `center`, `perimeterMeters`,
   * `areaSqMeters`) under the authenticated `userId`.
   */
  async function createMeasurement({
    userId,
    name,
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
      throw new AppError(
        "No verified user found for this access token.",
        404
      );
    }

    const savedDoc = await measurementRepository.createMeasurement({
      userId,
      name: name.trim(),
      notes,
      geometry: {
        type: "Polygon",
        coordinates: [coordinates],
      },
      center,
      perimeterMeters,
      areaSqMeters,
    });

    return formatMeasurementDocument(savedDoc);
  }

  /**
   * Lists ONLY the authenticated user's saved measurements.
   */
  async function listMeasurements({ userId }) {
    const docs = await measurementRepository.findMeasurementsByUser(userId);
    return docs.map(formatMeasurementDocument);
  }

  /**
   * Returns a single saved measurement ONLY if owned by `userId`.
   */
  async function getMeasurementById({ id, userId }) {
    const doc = await measurementRepository.findByIdAndUser(id, userId);
    if (!doc) {
      throw new AppError("Measurement not found.", 404);
    }
    return formatMeasurementDocument(doc);
  }

  /**
   * Deletes a single saved measurement ONLY if owned by `userId`.
   */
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
