/**
 * GPS Photo Stamp Repository (Data Access Layer)
 * ----------------------------------------------------------------------------
 * Isolates all Mongoose queries for the `gps_photo_stamps` collection.
 * Every read/delete query scopes by `userId` for strict owner-only access.
 */

const defaultPhotoStampModel = require("./gpsPhotoStamp.model");

function createGpsPhotoStampRepository({ model = defaultPhotoStampModel } = {}) {
  async function createPhotoStamp(data) {
    const doc = new model(data);
    const saved = await doc.save();
    return saved.toObject ? saved.toObject() : saved;
  }

  async function findPhotoStampsByUser(userId) {
    return model.find({ userId }).sort({ createdAt: -1 }).lean().exec();
  }

  async function findByIdAndUser(id, userId) {
    return model.findOne({ _id: id, userId }).lean().exec();
  }

  async function deleteByIdAndUser(id, userId) {
    return model.findOneAndDelete({ _id: id, userId }).lean().exec();
  }

  return {
    createPhotoStamp,
    findPhotoStampsByUser,
    findByIdAndUser,
    deleteByIdAndUser,
  };
}

const gpsPhotoStampRepository = createGpsPhotoStampRepository();

module.exports = {
  ...gpsPhotoStampRepository,
  createGpsPhotoStampRepository,
};
