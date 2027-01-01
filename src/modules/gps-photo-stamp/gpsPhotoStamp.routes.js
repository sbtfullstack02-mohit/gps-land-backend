/**
 * GPS Photo Stamp Routes
 * ----------------------------------------------------------------------------
 * All routes under `/api/gps-photo-stamps` require Bearer JWT and scope
 * records strictly to `req.user.id`.
 *
 * Uses `multer` memoryStorage with a 10 MB limit and image MIME-type filter.
 * Uploading a file is optional right now (falls back to a dummy image).
 */

const express = require("express");
const multer = require("multer");
const gpsPhotoStampController = require("./gpsPhotoStamp.controller");
const { requireAuth } = require("../../middlewares/auth.middleware");
const AppError = require("../../utils/appError");
const {
  validateCreatePhotoStampRequest,
  validatePhotoStampIdParam,
} = require("./gpsPhotoStamp.validator");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max upload size before compression
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
      return cb(null, true);
    }
    return cb(new AppError("Only image files (JPEG, PNG, WebP) are allowed.", 400));
  },
});

const router = express.Router();

/**
 * @route   POST /api/gps-photo-stamps
 * @desc    Compress & save a GPS photo stamp (uses dummy image if no file sent).
 * @access  Private (Bearer JWT)
 */
router.post(
  "/",
  requireAuth,
  upload.single("image"),
  validateCreatePhotoStampRequest,
  gpsPhotoStampController.create
);

/**
 * @route   GET /api/gps-photo-stamps
 * @desc    List logged-in user's saved GPS photo stamps.
 * @access  Private (Bearer JWT)
 */
router.get("/", requireAuth, gpsPhotoStampController.list);

/**
 * @route   GET /api/gps-photo-stamps/:id
 * @desc    Get one saved GPS photo stamp owned by the logged-in user.
 * @access  Private (Bearer JWT)
 */
router.get(
  "/:id",
  requireAuth,
  validatePhotoStampIdParam,
  gpsPhotoStampController.getById
);

/**
 * @route   DELETE /api/gps-photo-stamps/:id
 * @desc    Delete one saved GPS photo stamp owned by the logged-in user.
 * @access  Private (Bearer JWT)
 */
router.delete(
  "/:id",
  requireAuth,
  validatePhotoStampIdParam,
  gpsPhotoStampController.remove
);

module.exports = router;
