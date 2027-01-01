/**
 * Measurement Routes
 * ----------------------------------------------------------------------------
 * Defines all HTTP endpoints under `/api/measurements`.
 * - `/calculate` stays public so users can preview distances before logging in.
 * - All save/list/get/delete routes require a valid JWT (`requireAuth`) and
 *   strictly scope data to `req.user.id`.
 */

const express = require("express");
const measurementController = require("../controllers/measurement.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const {
  validateCreateMeasurementRequest,
  validateMeasurementIdParam,
} = require("../validators/measurement.validator");

const router = express.Router();

/**
 * @route   POST /api/measurements
 * @desc    Save a frontend-calculated land measurement for the logged-in user.
 * @access  Private (Bearer JWT)
 */
router.post(
  "/",
  requireAuth,
  validateCreateMeasurementRequest,
  measurementController.create
);

/**
 * @route   GET /api/measurements
 * @desc    List ONLY the logged-in user's saved land measurements.
 * @access  Private (Bearer JWT)
 */
router.get("/", requireAuth, measurementController.list);

/**
 * @route   GET /api/measurements/:id
 * @desc    Fetch a single saved measurement owned by the logged-in user.
 * @access  Private (Bearer JWT)
 */
router.get(
  "/:id",
  requireAuth,
  validateMeasurementIdParam,
  measurementController.getById
);

/**
 * @route   DELETE /api/measurements/:id
 * @desc    Delete a single saved measurement owned by the logged-in user.
 * @access  Private (Bearer JWT)
 */
router.delete(
  "/:id",
  requireAuth,
  validateMeasurementIdParam,
  measurementController.remove
);

module.exports = router;
