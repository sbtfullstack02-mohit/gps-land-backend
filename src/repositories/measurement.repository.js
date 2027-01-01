/**
 * Measurement Repository (Data Access Layer)
 * ----------------------------------------------------------------------------
 * Isolates all Mongoose queries for the `measurements` collection (SRP/DIP).
 * Every read/delete query accepts `userId` to strictly enforce data ownership.
 */

const defaultMeasurementModel = require("../models/measurement.model");

/**
 * Factory function creating the measurement repository (injectable for tests).
 */
function createMeasurementRepository({ model = defaultMeasurementModel } = {}) {
  /**
   * Saves a new land measurement document in MongoDB.
   */
  async function createMeasurement(data) {
    const doc = new model(data);
    const saved = await doc.save();
    return saved.toObject ? saved.toObject() : saved;
  }

  /**
   * Lists saved measurements belonging ONLY to `userId`, newest-first.
   */
  async function findMeasurementsByUser(userId) {
    return model.find({ userId }).sort({ createdAt: -1 }).lean().exec();
  }

  /**
   * Finds a single saved measurement ONLY if it belongs to `userId`.
   */
  async function findByIdAndUser(id, userId) {
    return model.findOne({ _id: id, userId }).lean().exec();
  }

  /**
   * Deletes a single saved measurement ONLY if it belongs to `userId`.
   */
  async function deleteByIdAndUser(id, userId) {
    return model.findOneAndDelete({ _id: id, userId }).lean().exec();
  }

  return {
    createMeasurement,
    findMeasurementsByUser,
    findByIdAndUser,
    deleteByIdAndUser,
  };
}

const measurementRepository = createMeasurementRepository();

module.exports = {
  ...measurementRepository,
  createMeasurementRepository,
};
