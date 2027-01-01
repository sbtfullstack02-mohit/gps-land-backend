/**
 * GPS Photo Stamp Mongoose Model (`gps_photo_stamps` collection)
 * ----------------------------------------------------------------------------
 * Stores compressed photo data, selected stamp style, and capture timestamp
 * for each authenticated user.
 */

const mongoose = require("mongoose");

const STAMP_STYLES = [
  "classic_bar",
  "compact_card",
  "survey_report",
  "minimal_line",
  "map_details",
  "top_banner",
];

const DEFAULT_STAMP_STYLE = "classic_bar";

const gpsPhotoStampSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required."],
      index: true,
    },

    /**
     * Visual stamp layout selected by the user when capturing the photo.
     * Defaults to `"classic_bar"`.
     */
    stampStyle: {
      type: String,
      enum: STAMP_STYLES,
      default: DEFAULT_STAMP_STYLE,
      required: true,
    },

    /**
     * Compressed JPEG image stored as a base64 data URI alongside size metrics.
     */
    image: {
      dataUrl: {
        type: String,
        required: [true, "Compressed image data is required."],
      },
      mimeType: {
        type: String,
        default: "image/jpeg",
      },
      originalSizeBytes: {
        type: Number,
        required: true,
        min: 0,
      },
      compressedSizeBytes: {
        type: Number,
        required: true,
        min: 0,
      },
      isDummy: {
        type: Boolean,
        default: false,
      },
    },

    /**
     * Timestamp when the photo was captured (defaults to server time if omitted).
     */
    capturedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "gps_photo_stamps",
  }
);

const GpsPhotoStamp = mongoose.model("GpsPhotoStamp", gpsPhotoStampSchema);

module.exports = GpsPhotoStamp;
module.exports.STAMP_STYLES = STAMP_STYLES;
module.exports.DEFAULT_STAMP_STYLE = DEFAULT_STAMP_STYLE;
