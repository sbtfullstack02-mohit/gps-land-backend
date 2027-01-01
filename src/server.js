/**
 * Application Entry Point (Server Bootstrap)
 * ----------------------------------------------------------------------------
 * Connects to MongoDB first, then starts the HTTP server.
 * Starting the server only after the database connection succeeds guarantees
 * incoming API requests never hit an uninitialized database layer.
 */

const http = require("http");
const app = require("./app");
const envConfig = require("./config/env");
const { connectDatabase, disconnectDatabase } = require("./config/database");

/**
 * Bootstraps the database connection and starts listening for HTTP requests.
 */
async function startServer() {
  try {
    // Wait for MongoDB to connect before accepting any traffic
    await connectDatabase();

    const server = http.createServer(app);

    server.listen(envConfig.port, () => {
      console.log(
        `[Server] GPS Land Backend running in "${envConfig.nodeEnv}" mode on http://localhost:${envConfig.port}`
      );
      console.log(
        `[Server] Register API ready at POST http://localhost:${envConfig.port}/api/auth/register`
      );
      console.log(
        `[Server] Swagger UI docs available at http://localhost:${envConfig.port}/api-docs`
      );
    });

    /**
     * Graceful shutdown handler so active HTTP requests finish cleanly and
     * the MongoDB connection closes properly when the process is stopped.
     *
     * @param {string} signal - OS termination signal (SIGINT or SIGTERM).
     */
    const handleShutdown = (signal) => {
      console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on("SIGINT", () => handleShutdown("SIGINT"));
    process.on("SIGTERM", () => handleShutdown("SIGTERM"));
  } catch (error) {
    console.error("[Server] Failed to start application:", error.message);
    process.exit(1);
  }
}

startServer();
