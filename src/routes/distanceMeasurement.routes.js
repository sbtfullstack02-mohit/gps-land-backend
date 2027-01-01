/**
 * Distance Measurement Routes
 * ----------------------------------------------------------------------------
 * All routes under `/api/distance-measurements` require Bearer JWT and scope
 * data strictly to `req.user.id`.
 */

const express = require("express");
const distanceMeasurementController = require("../controllers/distanceMeasurement.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const {
  validateCreateDistanceMeasurementRequest,
  validateMeasurementIdParam,
} = require("../validators/distanceMeasurement.validator");

const router = express.Router();

router.post(
  "/",
  requireAuth,
  validateCreateDistanceMeasurementRequest,
  distanceMeasurementController.create
);

router.get("/", requireAuth, distanceMeasurementController.list);

router.get(
  "/:id",
  requireAuth,
  validateMeasurementIdParam,
  distanceMeasurementController.getById
);

router.delete(
  "/:id",
  requireAuth,
  validateMeasurementIdParam,
  distanceMeasurementController.remove
);

module.exports = router;
