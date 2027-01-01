/**
 * OpenAPI Path Definitions — Distance Measurements (`LineString`)
 * ----------------------------------------------------------------------------
 * All endpoints under `/api/distance-measurements` require Bearer JWT and
 * strictly scope records to the logged-in user.
 */

const distanceMeasurementPaths = {
  "/api/distance-measurements": {
    post: {
      tags: ["Distance Measurements"],
      summary: "Save a distance (LineString) measurement (Private)",
      description:
        "Requires Bearer JWT. Saves `name`, optional `notes`, `geometry` (`LineString`), `segments` count, and `totalDistance` (`meters`, `ft`, `km`, `mi`) directly in MongoDB `distance_measurements`.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/CreateDistanceMeasurementRequest",
            },
          },
        },
      },
      responses: {
        201: {
          description: "Distance measurement saved successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/DistanceMeasurementItemResponse",
              },
            },
          },
        },
        400: {
          description: "Validation failed.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
        401: {
          description: "Unauthorized — missing, invalid, or expired Bearer token.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
      },
    },

    get: {
      tags: ["Distance Measurements"],
      summary: "List logged-in user's saved distance measurements (Private)",
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: "Distance measurements fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/DistanceMeasurementListResponse",
              },
            },
          },
        },
        401: {
          description: "Unauthorized — missing, invalid, or expired Bearer token.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
      },
    },
  },

  "/api/distance-measurements/{id}": {
    get: {
      tags: ["Distance Measurements"],
      summary: "Get one saved distance measurement (Private)",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: { type: "string" },
        },
      ],
      responses: {
        200: {
          description: "Distance measurement fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/DistanceMeasurementItemResponse",
              },
            },
          },
        },
        400: {
          description: "Invalid ID.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
        401: {
          description: "Unauthorized.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
        404: {
          description: "Distance measurement not found.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
      },
    },

    delete: {
      tags: ["Distance Measurements"],
      summary: "Delete one saved distance measurement (Private)",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: { type: "string" },
        },
      ],
      responses: {
        200: {
          description: "Distance measurement deleted successfully.",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: {
                    type: "string",
                    example: "Distance measurement deleted successfully.",
                  },
                  data: {
                    type: "object",
                    properties: {
                      id: { type: "string", example: "6b37701207aa41b7d3f9c201" },
                    },
                  },
                },
              },
            },
          },
        },
        400: {
          description: "Invalid ID.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
        401: {
          description: "Unauthorized.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
        404: {
          description: "Distance measurement not found.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
      },
    },
  },
};

module.exports = distanceMeasurementPaths;
