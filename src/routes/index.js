/**
 * Central API Router
 * ----------------------------------------------------------------------------
 * Aggregates all feature route modules under the `/api` prefix.
 * As the project grows (e.g., `/api/lands`, `/api/gps`, `/api/users`), each
 * feature can be plugged in right here without cluttering `app.js`.
 */

const express = require("express");
const authRoutes = require("../modules/auth/auth.routes");
const areaMeasurementRoutes = require("../modules/area-measurement/areaMeasurement.routes");
const distanceMeasurementRoutes = require("../modules/distance-measurement/distanceMeasurement.routes");
const gpsPhotoStampRoutes = require("../modules/gps-photo-stamp/gpsPhotoStamp.routes");
const { sendSuccess } = require("../utils/apiResponse");

const router = express.Router();

/**
 * @route   GET /api/health
 * @desc    Lightweight health-check endpoint to verify the server is running.
 * @access  Public
 */
router.get("/health", (_req, res) => {
  return sendSuccess(res, 200, "GPS Land Backend API is running smoothly.", {
    status: "OK",
    timestamp: new Date().toISOString(),
  });
});

// Mount authentication routes at /api/auth
router.use("/auth", authRoutes);

// Mount GPS land area measurement routes at /api/measurements
router.use("/measurements", areaMeasurementRoutes);

// Mount GPS distance (LineString) measurement routes at /api/distance-measurements
router.use("/distance-measurements", distanceMeasurementRoutes);

// Mount GPS photo stamp routes at /api/gps-photo-stamps
router.use("/gps-photo-stamps", gpsPhotoStampRoutes);

module.exports = router;
