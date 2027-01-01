/**
 * Distance Measurement Repository (Data Access Layer)
 * ----------------------------------------------------------------------------
 * Isolates all Mongoose queries for the `distance_measurements` collection.
 * Every read/delete query scopes by `userId` for strict owner-only access.
 */

const defaultDistanceModel = require("../models/distanceMeasurement.model");

function createDistanceMeasurementRepository({ model = defaultDistanceModel } = {}) {
  async function createDistanceMeasurement(data) {
    const doc = new model(data);
    const saved = await doc.save();
    return saved.toObject ? saved.toObject() : saved;
  }

  async function findDistanceMeasurementsByUser(userId) {
    return model.find({ userId }).sort({ createdAt: -1 }).lean().exec();
  }

  async function findByIdAndUser(id, userId) {
    return model.findOne({ _id: id, userId }).lean().exec();
  }

  async function deleteByIdAndUser(id, userId) {
    return model.findOneAndDelete({ _id: id, userId }).lean().exec();
  }

  return {
    createDistanceMeasurement,
    findDistanceMeasurementsByUser,
    findByIdAndUser,
    deleteByIdAndUser,
  };
}

const distanceMeasurementRepository = createDistanceMeasurementRepository();

module.exports = {
  ...distanceMeasurementRepository,
  createDistanceMeasurementRepository,
};
