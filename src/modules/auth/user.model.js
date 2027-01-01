/**
 * User Mongoose Model (Single Collection for Registration & OTP)
 * ----------------------------------------------------------------------------
 * Stores both unverified signups (temporarily holding OTP metadata) and
 * permanently verified users inside the single `users` collection.
 *
 * Key safety design:
 * - While `isVerified` is `false`, OTP fields (`otp`, `otpExpiresAt`,
 *   `sessionExpiresAt`, `lastSentAt`, `resendCount`, `failedAttempts`) are
 *   present on the document.
 * - A MongoDB **partial TTL index** on `sessionExpiresAt` automatically deletes
 *   ONLY unverified documents (`isVerified: false`) after 15 minutes.
 *   Verified users (`isVerified: true`) are NEVER deleted.
 * - As soon as the user verifies their OTP, `isVerified` becomes `true` and
 *   all temporary OTP fields are removed using `$unset`.
 */

const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    /**
     * User's first name.
     */
    firstName: {
      type: String,
      required: [true, "First name is required."],
      trim: true,
      minlength: [2, "First name must be at least 2 characters long."],
      maxlength: [50, "First name cannot exceed 50 characters."],
    },

    /**
     * User's last name.
     */
    lastName: {
      type: String,
      required: [true, "Last name is required."],
      trim: true,
      minlength: [2, "Last name must be at least 2 characters long."],
      maxlength: [50, "Last name cannot exceed 50 characters."],
    },

    /**
     * User's unique email address (stored in lowercase).
     */
    email: {
      type: String,
      required: [true, "Email address is required."],
      unique: true,
      trim: true,
      lowercase: true,
    },

    /**
     * Verification status:
     * - `false`: Pending OTP verification (temporary; auto-expires in 15 min).
     * - `true`:  Verified permanent user account.
     */
    isVerified: {
      type: Boolean,
      default: false,
    },

    /**
     * Temporary 6-digit dummy OTP (only present while `isVerified: false`).
     * Cleared (`$unset`) after successful verification, or set to `null`
     * if invalidated due to too many wrong attempts.
     */
    otp: {
      type: String,
      default: null,
    },

    /**
     * Expiry timestamp for the current 6-digit OTP (default: 5 minutes).
     */
    otpExpiresAt: {
      type: Date,
    },

    /**
     * Expiry timestamp for the unverified signup session (default: 15 minutes).
     * Used by the partial TTL index below to auto-delete ONLY unverified users.
     */
    sessionExpiresAt: {
      type: Date,
    },

    /**
     * Timestamp of the most recent OTP send (used for 30s resend cooldown).
     */
    lastSentAt: {
      type: Date,
    },

    /**
     * Number of times the OTP has been resent during this pending signup.
     */
    resendCount: {
      type: Number,
      default: 0,
    },

    /**
     * Number of consecutive wrong OTP attempts for the current OTP.
     */
    failedAttempts: {
      type: Number,
      default: 0,
    },
  },
  {
    /**
     * Automatically adds and maintains `createdAt` and `updatedAt` timestamps.
     */
    timestamps: true,

    /**
     * Removes Mongoose's internal `__v` version key from serialized output.
     */
    versionKey: false,
  }
);

/**
 * Partial TTL Index:
 * MongoDB automatically removes documents where `sessionExpiresAt` has passed,
 * ONLY when `isVerified` is `false`. Verified users are completely unaffected.
 */
userSchema.index(
  { sessionExpiresAt: 1 },
  {
    expireAfterSeconds: 0,
    partialFilterExpression: { isVerified: false },
  }
);

const User = mongoose.model("User", userSchema);

module.exports = User;
