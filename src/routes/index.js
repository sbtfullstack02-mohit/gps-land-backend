/**
 * Central API Router
 * ----------------------------------------------------------------------------
 * Aggregates all feature route modules under the `/api` prefix.
 * As the project grows (e.g., `/api/lands`, `/api/gps`, `/api/users`), each
 * feature can be plugged in right here without cluttering `app.js`.
 */

const express = require("express");
const authRoutes = require("./auth.routes");
const measurementRoutes = require("./measurement.routes");
const distanceMeasurementRoutes = require("./distanceMeasurement.routes");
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

// Mount GPS land measurement routes at /api/measurements
router.use("/measurements", measurementRoutes);

// Mount GPS distance (LineString) measurement routes at /api/distance-measurements
router.use("/distance-measurements", distanceMeasurementRoutes);

module.exports = router;
