/**
 * Express Application Setup
 * ----------------------------------------------------------------------------
 * Configures global middleware, API routes, and error handling WITHOUT
 * starting the network server. Separating `app.js` from `server.js` makes
 * automated integration testing simple (tests can import `app` directly).
 */

const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const apiRoutes = require("./routes");
const { swaggerSpec, swaggerUiOptions } = require("./docs/swagger");
const {
  notFoundHandler,
  globalErrorHandler,
} = require("./middlewares/error.middleware");

const app = express();

// Enable Cross-Origin Resource Sharing so frontend/mobile clients can call this API
app.use(cors());

// Parse incoming JSON payloads (limits payload size to protect against abuse)
app.use(express.json({ limit: "1mb" }));

// Parse URL-encoded form payloads (e.g., standard HTML form submissions)
app.use(express.urlencoded({ extended: true }));

// Expose raw OpenAPI JSON specification (useful for Postman import or codegen)
app.get("/api-docs.json", (_req, res) => {
  res.status(200).json(swaggerSpec);
});

// Mount interactive Swagger UI documentation at /api-docs
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, swaggerUiOptions)
);

// Mount all versioned/feature API routes under /api
app.use("/api", apiRoutes);

// Catch unmatched routes and convert them into 404 errors
app.use(notFoundHandler);

// Global error handler MUST be registered last in the middleware chain
app.use(globalErrorHandler);

module.exports = app;
