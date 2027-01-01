/**
 * OpenAPI Path Definitions — System Health
 * ----------------------------------------------------------------------------
 * Documents health-check endpoints used for monitoring and local verification.
 */

const healthPaths = {
  "/api/health": {
    get: {
      tags: ["Health"],
      summary: "API health check",
      description:
        "Returns a simple OK status and current server timestamp to verify the backend is up and responding.",
      responses: {
        200: {
          description: "Server is running normally.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/HealthSuccessResponse",
              },
            },
          },
        },
      },
    },
  },
};

module.exports = healthPaths;
