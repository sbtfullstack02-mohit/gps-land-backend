/**
 * Swagger / OpenAPI 3.0 Configuration
 * ----------------------------------------------------------------------------
 * Assembles the complete OpenAPI specification from modular schema and path
 * files (Single Responsibility Principle & Open/Closed Principle).
 *
 * When adding a new feature module later (e.g., `land.paths.js`), simply
 * import it here and spread it into `paths`.
 */

const envConfig = require("../config/env");
const schemas = require("./schemas");
const healthPaths = require("./paths/health.paths");
const authPaths = require("./paths/auth.paths");
const measurementPaths = require("./paths/measurement.paths");
const distanceMeasurementPaths = require("./paths/distanceMeasurement.paths");
const gpsPhotoStampPaths = require("./paths/gpsPhotoStamp.paths");

/**
 * Complete OpenAPI 3.0.3 specification document consumed by Swagger UI
 * and also served directly at `GET /api-docs.json`.
 */
const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "GPS Land Backend API",
    version: "1.0.0",
    description:
      "Interactive API documentation for the GPS Land Backend service. Use the **Try it out** button on any endpoint to test requests live.",
  },
  servers: [
    {
      url: `http://localhost:${envConfig.port}`,
      description: "Local development server",
    },
  ],
  tags: [
    {
      name: "Health",
      description: "Server status and connectivity checks",
    },
    {
      name: "Authentication",
      description: "User registration and authentication endpoints",
    },
    {
      name: "Measurements",
      description:
        "Land area measurements (Polygon, mode: tap_points / pending walk_gps, 8 land units)",
    },
    {
      name: "Distance Measurements",
      description: "Open path distance measurements (LineString, meters/ft/km/mi)",
    },
    {
      name: "GPS Photo Stamp",
      description:
        "Compressed GPS photo stamps with 6 stamp styles (default: classic_bar)",
    },
  ],
  paths: {
    ...healthPaths,
    ...authPaths,
    ...measurementPaths,
    ...distanceMeasurementPaths,
    ...gpsPhotoStampPaths,
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description:
          "Enter the JWT token returned by POST /api/auth/verify-otp or POST /api/auth/verify-login-otp.",
      },
    },
    schemas,
  },
};

/**
 * Visual & usability options passed to `swagger-ui-express`.
 */
const swaggerUiOptions = {
  explorer: true,
  customSiteTitle: "GPS Land Backend — Swagger Docs",
};

module.exports = {
  swaggerSpec,
  swaggerUiOptions,
};
