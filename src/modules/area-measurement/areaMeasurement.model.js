/**
 * Measurement Mongoose Model (Land Area — `measurements` collection)
 * ----------------------------------------------------------------------------
 * Stores closed land area plots (`Polygon`) with full pre-computed values
 * saved directly inside MongoDB so every unit is immediately visible and
 * queryable in MongoDB Compass:
 * - `mode`: `"tap_points"` (active) or `"walk_gps"` (reserved for future).
 * - `preferredUnit`: user's selected display unit out of the 8 land units.
 * - `segments`: total number of sides/edges (e.g., 4 for a square).
 * - `totalDistance`: `{ meters, ft, km, mi }`.
 * - `area`: `{ sqMeters, sqFeet, sqYards, acres, hectares, bigha, guntha, cent }`.
 */

const mongoose = require("mongoose");

const AREA_UNITS = [
  "sqMeters",
  "sqFeet",
  "sqYards",
  "acres",
  "hectares",
  "bigha",
  "guntha",
  "cent",
];

const MEASUREMENT_MODES = ["tap_points", "walk_gps"];

const measurementSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required."],
      index: true,
    },

    name: {
      type: String,
      required: [true, "Area name is required."],
      trim: true,
      minlength: [2, "Area name must be at least 2 characters long."],
      maxlength: [100, "Area name cannot exceed 100 characters."],
    },

    /**
     * How the area was captured.
     * Only `"tap_points"` is active now; `"walk_gps"` is reserved for later.
     */
    mode: {
      type: String,
      enum: MEASUREMENT_MODES,
      default: "tap_points",
    },

    /**
     * User's preferred land area unit selected on the frontend UI.
     */
    preferredUnit: {
      type: String,
      enum: AREA_UNITS,
      default: "sqMeters",
    },

    /**
     * Optional metadata object attached to the land plot.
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
     * Standard GeoJSON Polygon in `[longitude, latitude]` coordinate order.
     * Indexed with `2dsphere` for geospatial map queries.
     */
    geometry: {
      type: {
        type: String,
        enum: ["Polygon"],
        required: true,
        default: "Polygon",
      },
      coordinates: {
        type: [[[Number]]],
        required: [true, "Polygon coordinates are required."],
      },
    },

    /**
     * True polygon centroid ({ lat, lng }) for map label/pin placement.
     */
    center: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },

    /**
     * Total number of sides/segments around the plot (e.g., 4 for a square).
     */
    segments: {
      type: Number,
      required: true,
      min: 3,
    },

    /**
     * Total distance (perimeter) stored in all 4 distance units.
     */
    totalDistance: {
      meters: { type: Number, required: true, min: 0 },
      ft: { type: Number, required: true, min: 0 },
      km: { type: Number, required: true, min: 0 },
      mi: { type: Number, required: true, min: 0 },
    },

    /**
     * Total land area stored in all 8 supported land units.
     */
    area: {
      sqMeters: { type: Number, required: true, min: 0 },
      sqFeet: { type: Number, required: true, min: 0 },
      sqYards: { type: Number, required: true, min: 0 },
      acres: { type: Number, required: true, min: 0 },
      hectares: { type: Number, required: true, min: 0 },
      bigha: { type: Number, required: true, min: 0 },
      guntha: { type: Number, required: true, min: 0 },
      cent: { type: Number, required: true, min: 0 },
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "measurements",
  }
);

measurementSchema.index({ geometry: "2dsphere" });

const Measurement = mongoose.model("Measurement", measurementSchema);

module.exports = Measurement;
module.exports.AREA_UNITS = AREA_UNITS;
module.exports.MEASUREMENT_MODES = MEASUREMENT_MODES;
