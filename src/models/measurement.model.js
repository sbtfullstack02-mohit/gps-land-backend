/**
 * Measurement Mongoose Model (Minimal Source-of-Truth Schema)
 * ----------------------------------------------------------------------------
 * Stores only essential land plot data in the `measurements` collection:
 *   - `userId`          : Owner reference (`users` collection)
 *   - `name`            : Friendly label (e.g., "Area 1")
 *   - `geometry`        : Standard GeoJSON Polygon ([lng, lat], auto-closed)
 *   - `center`          : Geometric centroid ({ lat, lng }) for map labels/pins
 *   - `perimeterMeters` : Base perimeter in meters
 *   - `areaSqMeters`    : Base area in square meters
 *
 * Redundant values (`points`, `segments`, `feet`, `acres`, `hectares`, etc.)
 * are NOT stored here — they are computed dynamically in the API response so
 * MongoDB stays small and can never fall out of sync.
 */

const mongoose = require("mongoose");

const measurementSchema = new mongoose.Schema(
  {
    /**
     * Reference to the verified user who created this land measurement.
     */
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required."],
      index: true,
    },

    /**
     * Friendly name assigned by the user (e.g., "Area 1", "North Farm").
     */
    name: {
      type: String,
      required: [true, "Area name is required."],
      trim: true,
      minlength: [2, "Area name must be at least 2 characters long."],
      maxlength: [100, "Area name cannot exceed 100 characters."],
    },

    /**
     * Optional metadata object attached to the land plot.
     * None of these nested fields are required.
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
     * Indexed with `2dsphere` to support future geospatial map queries
     * (e.g., "find saved land plots near me").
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
     * True polygon centroid ({ lat, lng }) for displaying labels/pins on maps.
     */
    center: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },

    /**
     * Base total perimeter in meters.
     */
    perimeterMeters: {
      type: Number,
      required: true,
      min: 0,
    },

    /**
     * Base total surface area in square meters.
     */
    areaSqMeters: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "measurements",
  }
);

// Enable MongoDB geospatial queries on the saved land polygons
measurementSchema.index({ geometry: "2dsphere" });

const Measurement = mongoose.model("Measurement", measurementSchema);

module.exports = Measurement;
