/**
 * Database Connection Module
 * ----------------------------------------------------------------------------
 * Handles establishing and closing the MongoDB connection through Mongoose.
 * Keeping database lifecycle logic isolated here ensures `server.js` stays
 * clean, simple, and easy to read (KISS & Single Responsibility Principle).
 */

const mongoose = require("mongoose");
const envConfig = require("./env");

/**
 * Connects to MongoDB using the URI defined in `envConfig`.
 * Throws an error if the connection fails so the server startup can exit
 * cleanly instead of running in a broken state without a database.
 *
 * @returns {Promise<void>}
 */
async function connectDatabase() {
  // Log when the connection is unexpectedly lost after initial startup
  mongoose.connection.on("disconnected", () => {
    console.warn("[Database] MongoDB disconnected.");
  });

  // Log runtime database errors for easier debugging
  mongoose.connection.on("error", (error) => {
    console.error("[Database] MongoDB runtime error:", error.message);
  });

  // Establish the connection (Mongoose 9 uses sensible modern defaults automatically)
  await mongoose.connect(envConfig.mongoUri);
  console.log(`[Database] Connected to MongoDB: ${mongoose.connection.name}`);
}

/**
 * Gracefully closes the MongoDB connection during server shutdown.
 *
 * @returns {Promise<void>}
 */
async function disconnectDatabase() {
  await mongoose.connection.close();
  console.log("[Database] MongoDB connection closed.");
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
};
