/**
 * GPS Photo Stamp Controller (HTTP Presentation Layer)
 * ----------------------------------------------------------------------------
 * Reads owner identity strictly from `req.user.id` (Bearer JWT middleware).
 */

const gpsPhotoStampService = require("./gpsPhotoStamp.service");
const { sendSuccess } = require("../../utils/apiResponse");

async function create(req, res) {
  const { stampStyle, capturedAt } = req.body;
  const photoStamp = await gpsPhotoStampService.createPhotoStamp({
    userId: req.user.id,
    stampStyle,
    capturedAt,
    file: req.file,
  });

  return sendSuccess(res, 201, "GPS photo stamp saved successfully.", {
    photoStamp,
  });
}

async function list(req, res) {
  const photoStamps = await gpsPhotoStampService.listPhotoStamps({
    userId: req.user.id,
  });

  return sendSuccess(res, 200, "GPS photo stamps fetched successfully.", {
    count: photoStamps.length,
    photoStamps,
  });
}

async function getById(req, res) {
  const photoStamp = await gpsPhotoStampService.getPhotoStampById({
    id: req.params.id,
    userId: req.user.id,
  });

  return sendSuccess(res, 200, "GPS photo stamp fetched successfully.", {
    photoStamp,
  });
}

async function remove(req, res) {
  const deleted = await gpsPhotoStampService.deletePhotoStamp({
    id: req.params.id,
    userId: req.user.id,
  });

  return sendSuccess(
    res,
    200,
    "GPS photo stamp deleted successfully.",
    deleted
  );
}

module.exports = {
  create,
  list,
  getById,
  remove,
};
