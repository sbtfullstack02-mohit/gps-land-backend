/**
 * Distance Measurement Mongoose Model (`distance_measurements` collection)
 * ----------------------------------------------------------------------------
 * Stores open path/line distance measurements (`LineString`) with `segments`
 * count and all 4 distance units (`meters`, `ft`, `km`, `mi`) saved directly
 * inside MongoDB for instant visibility in MongoDB Compass and easy querying.
 */

const mongoose = require("mongoose");

const distanceMeasurementSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required."],
      index: true,
    },

    name: {
      type: String,
      required: [true, "Distance name is required."],
      trim: true,
      minlength: [2, "Distance name must be at least 2 characters long."],
      maxlength: [100, "Distance name cannot exceed 100 characters."],
    },

    /**
     * Optional metadata object attached to the distance path.
     */
    notes: {
      ownerName: {
        type: String,
        trim: true,
        maxlength: [100, "Owner name cannot exceed 100 characters."],
        default: "",
      },
      surveyNumber: {
        type: String,
        trim: true,
        maxlength: [100, "Survey number cannot exceed 100 characters."],
        default: "",
      },
      text: {
        type: String,
        trim: true,
        maxlength: [500, "Notes text cannot exceed 500 characters."],
        default: "",
      },
    },

    /**
     * Standard GeoJSON LineString in `[longitude, latitude]` coordinate order.
     * Indexed with `2dsphere` for geospatial map queries.
     */
    geometry: {
      type: {
        type: String,
        enum: ["LineString"],
        required: true,
        default: "LineString",
      },
      coordinates: {
        type: [[Number]],
        required: [true, "LineString coordinates are required."],
      },
    },

    /**
     * Total number of line segments (`coordinates.length - 1`).
     * Example: 3 points A→B→C = 2 segments.
     */
    segments: {
      type: Number,
      required: true,
      min: 1,
    },

    /**
     * Total path distance stored in all 4 distance units.
     */
    totalDistance: {
      meters: { type: Number, required: true, min: 0 },
      ft: { type: Number, required: true, min: 0 },
      km: { type: Number, required: true, min: 0 },
      mi: { type: Number, required: true, min: 0 },
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "distance_measurements",
  }
);

distanceMeasurementSchema.index({ geometry: "2dsphere" });

const DistanceMeasurement = mongoose.model(
  "DistanceMeasurement",
  distanceMeasurementSchema
);

module.exports = DistanceMeasurement;
