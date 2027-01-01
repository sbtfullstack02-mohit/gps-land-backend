/**
 * GPS Photo Stamp Service (Business Logic Layer)
 * ----------------------------------------------------------------------------
 * Coordinates photo compression (using uploaded file buffer or dummy image
 * fallback for testing) and stores the compressed photo, selected stamp style,
 * and capture timestamp inside MongoDB `gps_photo_stamps`.
 */

const defaultPhotoStampRepository = require("./gpsPhotoStamp.repository");
const defaultUserModel = require("../auth/user.model");
const {
  createDummyImageBuffer,
  compressImageToJpeg,
} = require("../../utils/imageCompressor");
const { toUnixMs } = require("../../utils/timestamp");
const AppError = require("../../utils/appError");

/**
 * Formats a persisted GPS photo stamp document into a clean API response object.
 */
function formatPhotoStampDocument(doc) {
  const original = doc.image.originalSizeBytes || 0;
  const compressed = doc.image.compressedSizeBytes || 0;
  const savedPercent =
    original > 0 ? Math.round(((original - compressed) / original) * 10000) / 100 : 0;

  return {
    id: doc._id,
    userId: doc.userId,
    stampStyle: doc.stampStyle,
    image: {
      dataUrl: doc.image.dataUrl,
      mimeType: doc.image.mimeType,
      originalSizeBytes: original,
      compressedSizeBytes: compressed,
      compressionSavingsPercent: savedPercent,
      isDummy: Boolean(doc.image.isDummy),
    },
    capturedAt: toUnixMs(doc.capturedAt),
    createdAt: toUnixMs(doc.createdAt),
    updatedAt: toUnixMs(doc.updatedAt),
  };
}

function createGpsPhotoStampService({
  photoStampRepository = defaultPhotoStampRepository,
  userModel = defaultUserModel,
  dummyImageGenerator = createDummyImageBuffer,
  imageCompressor = compressImageToJpeg,
} = {}) {
  async function createPhotoStamp({ userId, stampStyle, capturedAt, file }) {
    const user = await userModel
      .findById(userId)
      .select("_id isVerified")
      .lean()
      .exec();

    if (!user || !user.isVerified) {
      throw new AppError("No verified user found for this access token.", 404);
    }

    // Use uploaded image when provided; otherwise generate a dummy image for testing
    const isDummy = !file || !file.buffer;
    const rawBuffer = isDummy ? await dummyImageGenerator() : file.buffer;

    let compressed;
    try {
      compressed = await imageCompressor(rawBuffer);
    } catch (_error) {
      throw new AppError(
        "Failed to process image. Please upload a valid image file (JPEG, PNG, WebP).",
        400
      );
    }

    const savedDoc = await photoStampRepository.createPhotoStamp({
      userId,
      stampStyle,
      image: {
        ...compressed,
        isDummy,
      },
      capturedAt,
    });

    return formatPhotoStampDocument(savedDoc);
  }

  async function listPhotoStamps({ userId }) {
    const docs = await photoStampRepository.findPhotoStampsByUser(userId);
    return docs.map(formatPhotoStampDocument);
  }

  async function getPhotoStampById({ id, userId }) {
    const doc = await photoStampRepository.findByIdAndUser(id, userId);
    if (!doc) {
      throw new AppError("GPS photo stamp not found.", 404);
    }
    return formatPhotoStampDocument(doc);
  }

  async function deletePhotoStamp({ id, userId }) {
    const deleted = await photoStampRepository.deleteByIdAndUser(id, userId);
    if (!deleted) {
      throw new AppError("GPS photo stamp not found.", 404);
    }
    return { id: deleted._id };
  }

  return {
    createPhotoStamp,
    listPhotoStamps,
    getPhotoStampById,
    deletePhotoStamp,
  };
}

const gpsPhotoStampService = createGpsPhotoStampService();

module.exports = {
  ...gpsPhotoStampService,
  createGpsPhotoStampService,
  formatPhotoStampDocument,
};
