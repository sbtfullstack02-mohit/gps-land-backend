/**
 * Image Compression & Dummy Image Utility (`sharp`)
 * ----------------------------------------------------------------------------
 * Isolates all image processing logic in one utility (Single Responsibility
 * Principle).
 *
 * Current behavior:
 * - Resizes oversized images to max width `1280px` without upscaling small ones.
 * - Compresses to JPEG (`quality: 75`) and returns a ready-to-use base64 data URI.
 * - Provides a lightweight dummy image buffer when no photo file is uploaded
 *   so backend testing works immediately in Swagger UI and Postman.
 *
 * Future scaling note:
 * If you move photo binaries to S3 or Cloudinary later, replace only the
 * storage return step here without modifying controllers or validators.
 */

const sharp = require("sharp");

const MAX_IMAGE_WIDTH = 1280;
const JPEG_QUALITY = 75;

/**
 * Generates a small valid dummy JPEG image buffer for testing when the client
 * does not upload a photo file.
 *
 * @returns {Promise<Buffer>} Raw image buffer.
 */
async function createDummyImageBuffer() {
  const svg = `
    <svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
      <rect width="800" height="600" fill="#2d4a3e" />
      <rect x="40" y="40" width="720" height="520" fill="none" stroke="#8fc1a9" stroke-width="4" stroke-dasharray="12 8" />
      <text x="400" y="285" font-family="Arial, sans-serif" font-size="36" font-weight="bold" fill="#ffffff" text-anchor="middle">
        GPS PHOTO STAMP
      </text>
      <text x="400" y="335" font-family="Arial, sans-serif" font-size="22" fill="#cfe5d8" text-anchor="middle">
        Dummy Placeholder Image (Backend Test)
      </text>
    </svg>
  `;

  return sharp(Buffer.from(svg)).png().toBuffer();
}

/**
 * Compresses an input image buffer to JPEG and returns base64 data URI along
 * with original vs. compressed size metrics.
 *
 * @param {Buffer} inputBuffer - Raw image bytes (uploaded file or dummy buffer).
 * @returns {Promise<{
 *   dataUrl: string,
 *   mimeType: string,
 *   originalSizeBytes: number,
 *   compressedSizeBytes: number
 * }>}
 */
async function compressImageToJpeg(inputBuffer) {
  const originalSizeBytes = inputBuffer.length;

  const compressedBuffer = await sharp(inputBuffer)
    .rotate() // Respect EXIF camera orientation from mobile photos
    .resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true })
    .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
    .toBuffer();

  const compressedSizeBytes = compressedBuffer.length;
  const mimeType = "image/jpeg";
  const dataUrl = `data:${mimeType};base64,${compressedBuffer.toString("base64")}`;

  return {
    dataUrl,
    mimeType,
    originalSizeBytes,
    compressedSizeBytes,
  };
}

module.exports = {
  createDummyImageBuffer,
  compressImageToJpeg,
};
