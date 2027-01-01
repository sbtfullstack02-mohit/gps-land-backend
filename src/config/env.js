/**
 * Environment Configuration Module
 * ----------------------------------------------------------------------------
 * Centralizes all environment variable reading and validation in one place
 * (Single Responsibility Principle & DRY). Other files import from here
 * instead of reading `process.env` directly, which makes defaults consistent
 * and refactoring much easier as the application grows.
 */

const fs = require("fs");
const path = require("path");

/**
 * Load variables from a local `.env` file when present.
 * Node.js 20.12+ provides `process.loadEnvFile` natively, so we avoid
 * adding an extra third-party package just to read environment variables.
 * In production environments where variables are injected by the host/cloud,
 * the `.env` file may not exist, so we check first and skip silently.
 */
const envFilePath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envFilePath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envFilePath);
}

/**
 * Frozen configuration object so accidental mutation at runtime is prevented.
 */
const envConfig = Object.freeze({
  /**
   * TCP port for the HTTP server. Falls back to 5000 for local development.
   */
  port: Number(process.env.PORT) || 5000,

  /**
   * Current execution mode. Used to control error detail exposure
   * (e.g., stack traces are only returned in development mode).
   */
  nodeEnv: process.env.NODE_ENV || "development",

  /**
   * MongoDB connection URI used by Mongoose.
   * Defaults to a local MongoDB instance so developers can start quickly.
   */
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/gps_land_db",

  /**
   * Secret key used to sign and verify JWT access tokens.
   * IMPORTANT: Always override `JWT_SECRET` in `.env` for production.
   */
  jwtSecret:
    process.env.JWT_SECRET || "dev_only_gps_land_jwt_secret_change_in_prod",

  /**
   * Access token expiration window (e.g., "1h", "7d").
   */
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
});

module.exports = envConfig;
