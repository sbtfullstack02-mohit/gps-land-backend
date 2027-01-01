/**
 * User Repository (Data Access Layer)
 * ----------------------------------------------------------------------------
 * Isolates all MongoDB / Mongoose queries for the single `users` collection.
 *
 * Handles both:
 * - Unverified pending signups (holding temporary OTP metadata)
 * - Verified permanent user accounts (`isVerified: true`, OTP fields removed)
 *
 * Keeping all queries here follows the Single Responsibility Principle and
 * keeps `auth.service.js` clean, readable, and easy to unit-test.
 */

const defaultUserModel = require("../models/user.model");

/**
 * Factory function creating the user repository (model injectable for tests).
 *
 * @param {object} [options={}]
 * @param {object} [options.model] - Mongoose User model.
 */
function createUserRepository({ model = defaultUserModel } = {}) {
  /**
   * Finds any user (verified or unverified) by normalized email address.
   * Also cleans up an expired unverified record immediately if MongoDB's
   * background TTL monitor hasn't swept it yet.
   *
   * @param {string} email - Normalized (trimmed, lowercase) email address.
   * @returns {Promise<object|null>} User document or null if missing/expired.
   */
  async function findByEmail(email) {
    const user = await model.findOne({ email }).lean().exec();
    if (!user) {
      return null;
    }

    if (
      !user.isVerified &&
      user.sessionExpiresAt &&
      Date.now() > new Date(user.sessionExpiresAt).getTime()
    ) {
      await model.deleteOne({ _id: user._id, isVerified: false }).exec();
      return null;
    }

    return user;
  }

  /**
   * Creates or refreshes an unverified signup record in `users` with a fresh OTP.
   * Using `upsert: true` allows a user whose previous OTP expired to cleanly
   * restart registration without hitting a duplicate-email conflict.
   *
   * @param {object} data
   * @param {string} data.firstName
   * @param {string} data.lastName
   * @param {string} data.email
   * @param {string} data.otp
   * @param {Date} data.otpExpiresAt
   * @param {Date} data.sessionExpiresAt
   * @param {Date} data.lastSentAt
   * @returns {Promise<object>} Saved unverified user document.
   */
  async function upsertUnverifiedUser({
    firstName,
    lastName,
    email,
    otp,
    otpExpiresAt,
    sessionExpiresAt,
    lastSentAt,
  }) {
    return model
      .findOneAndUpdate(
        { email, isVerified: false },
        {
          $set: {
            firstName,
            lastName,
            email,
            isVerified: false,
            otp,
            otpExpiresAt,
            sessionExpiresAt,
            lastSentAt,
            resendCount: 0,
            failedAttempts: 0,
          },
        },
        {
          upsert: true,
          returnDocument: "after",
          setDefaultsOnInsert: true,
        }
      )
      .lean()
      .exec();
  }

  /**
   * Replaces the OTP for an active unverified user in `users`.
   * Invalidates the old OTP, resets expiry timers, resets failed attempts,
   * and atomically increments `resendCount`.
   *
   * @param {object} data
   * @param {string} data.email
   * @param {string} data.otp
   * @param {Date} data.otpExpiresAt
   * @param {Date} data.sessionExpiresAt
   * @param {Date} data.lastSentAt
   * @returns {Promise<object|null>} Updated document or null if missing/expired.
   */
  async function updateOtpForUnverifiedUser({
    email,
    otp,
    otpExpiresAt,
    sessionExpiresAt,
    lastSentAt,
  }) {
    return model
      .findOneAndUpdate(
        {
          email,
          isVerified: false,
          sessionExpiresAt: { $gt: new Date() },
        },
        {
          $set: {
            otp,
            otpExpiresAt,
            sessionExpiresAt,
            lastSentAt,
            failedAttempts: 0,
          },
          $inc: { resendCount: 1 },
        },
        { returnDocument: "after" }
      )
      .lean()
      .exec();
  }

  /**
   * Stores a fresh login OTP on an already-verified user document in `users`.
   * Intentionally does NOT set `sessionExpiresAt` so the partial TTL index
   * never affects verified accounts.
   *
   * @param {object} data
   * @param {string} data.email
   * @param {string} data.otp
   * @param {Date} data.otpExpiresAt
   * @param {Date} data.lastSentAt
   * @returns {Promise<object|null>} Updated verified user document.
   */
  async function updateLoginOtp({ email, otp, otpExpiresAt, lastSentAt }) {
    return model
      .findOneAndUpdate(
        { email, isVerified: true },
        {
          $set: {
            otp,
            otpExpiresAt,
            lastSentAt,
            failedAttempts: 0,
          },
        },
        { returnDocument: "after" }
      )
      .lean()
      .exec();
  }

  /**
   * Atomically increments `failedAttempts` for either a registration OTP
   * (`isVerified: false`) or a login OTP (`isVerified: true`).
   * When `maxAttempts` is reached, invalidates the current OTP (`otp = null`)
   * so brute-forcing is stopped and the user must request a fresh OTP.
   *
   * @param {string} email
   * @param {number} maxAttempts
   * @param {boolean} [isVerified=false] - Whether this is a login OTP check.
   * @returns {Promise<{ failedAttempts: number, remainingAttempts: number, locked: boolean } | null>}
   */
  async function recordFailedOtpAttempt(email, maxAttempts, isVerified = false) {
    const filter = { email, isVerified };
    if (!isVerified) {
      filter.sessionExpiresAt = { $gt: new Date() };
    }

    const updated = await model
      .findOneAndUpdate(
        filter,
        { $inc: { failedAttempts: 1 } },
        { returnDocument: "after" }
      )
      .lean()
      .exec();

    if (!updated) {
      return null;
    }

    const locked = updated.failedAttempts >= maxAttempts;
    if (locked) {
      await model
        .updateOne(
          { email, isVerified },
          { $set: { otp: null, otpExpiresAt: new Date(0) } }
        )
        .exec();
    }

    return {
      failedAttempts: updated.failedAttempts,
      remainingAttempts: Math.max(0, maxAttempts - updated.failedAttempts),
      locked,
    };
  }

  /**
   * Removes temporary login OTP fields after a verified user logs in.
   *
   * @param {string} email
   * @returns {Promise<object|null>} Clean verified user document.
   */
  async function clearLoginOtp(email) {
    return model
      .findOneAndUpdate(
        { email, isVerified: true },
        {
          $unset: {
            otp: "",
            otpExpiresAt: "",
            lastSentAt: "",
            failedAttempts: "",
          },
        },
        { returnDocument: "after" }
      )
      .lean()
      .exec();
  }

  /**
   * Marks an unverified user as verified and removes (`$unset`) all temporary
   * OTP fields so the permanent document inside `users` stays completely clean.
   *
   * @param {string} email
   * @returns {Promise<object|null>} Verified user document.
   */
  async function markUserAsVerified(email) {
    return model
      .findOneAndUpdate(
        { email, isVerified: false },
        {
          $set: { isVerified: true },
          $unset: {
            otp: "",
            otpExpiresAt: "",
            sessionExpiresAt: "",
            lastSentAt: "",
            resendCount: "",
            failedAttempts: "",
          },
        },
        { returnDocument: "after" }
      )
      .lean()
      .exec();
  }

  return {
    findByEmail,
    upsertUnverifiedUser,
    updateOtpForUnverifiedUser,
    updateLoginOtp,
    recordFailedOtpAttempt,
    markUserAsVerified,
    clearLoginOtp,
  };
}

const userRepository = createUserRepository();

module.exports = {
  ...userRepository,
  createUserRepository,
};
