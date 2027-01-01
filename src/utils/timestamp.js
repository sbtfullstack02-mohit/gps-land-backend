/**
 * Timestamp Utility Helper (Unix Epoch Milliseconds)
 * ----------------------------------------------------------------------------
 * Centralizes conversion of Dates or date-like values into 13-digit Unix
 * epoch milliseconds (JavaScript standard, always UTC).
 *
 * Why keep one helper?
 * Follows DRY: every module (`auth`, `area-measurement`, `distance-measurement`,
 * `gps-photo-stamp`, `health`) returns consistent numeric Unix timestamps.
 */

/**
 * Converts a Date, timestamp number, or ISO string to Unix epoch milliseconds.
 * Returns `null` if the input is missing or invalid.
 *
 * @param {Date | number | string | null | undefined} value
 * @returns {number | null} 13-digit Unix timestamp in milliseconds.
 */
function toUnixMs(value) {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? Math.floor(value) : null;
  }

  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(ms) ? ms : null;
}

module.exports = {
  toUnixMs,
};
