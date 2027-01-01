/**
 * OpenAPI Path Definitions — GPS Land Measurements
 * ----------------------------------------------------------------------------
 * Documents all endpoints under `/api/measurements`.
 * All save/list/get/delete endpoints require Bearer JWT authentication and
 * strictly scope records to the logged-in user.
 */

const measurementPaths = {
  "/api/measurements": {
    post: {
      tags: ["Measurements"],
      summary: "Save a frontend-calculated land measurement (Private)",
      description:
        "Requires Bearer JWT. Accepts `name`, optional `notes` (`ownerName`, `surveyNumber`, `text`), `coordinates` (`[lng, lat]` array), `center` (`{ lat, lng }`), `perimeterMeters`, and `areaSqMeters`, and saves them under the logged-in user (`req.user.id`). Returns derived `segments` count and `totalDistance` (`meters`, `ft`, `km`, `mi`).",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/CreateMeasurementRequest",
            },
          },
        },
      },
      responses: {
        201: {
          description: "Measurement saved successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/MeasurementItemResponse",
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
      tags: ["Measurements"],
      summary: "List logged-in user's saved land measurements (Private)",
      description:
        "Requires Bearer JWT. Returns **ONLY** measurements owned by the logged-in user, sorted newest-first.",
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: "Measurements fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/MeasurementListResponse",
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

  "/api/measurements/{id}": {
    get: {
      tags: ["Measurements"],
      summary: "Get one saved measurement owned by logged-in user (Private)",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: { type: "string" },
          description: "MongoDB ObjectId of the measurement.",
        },
      ],
      responses: {
        200: {
          description: "Measurement fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/MeasurementItemResponse",
              },
            },
          },
        },
        400: {
          description: "Invalid measurement ID.",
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
        404: {
          description: "Measurement not found (or belongs to another user).",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
      },
    },

    delete: {
      tags: ["Measurements"],
      summary: "Delete one saved measurement owned by logged-in user (Private)",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: { type: "string" },
          description: "MongoDB ObjectId of the measurement.",
        },
      ],
      responses: {
        200: {
          description: "Measurement deleted successfully.",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: {
                    type: "string",
                    example: "Measurement deleted successfully.",
                  },
                  data: {
                    type: "object",
                    properties: {
                      id: { type: "string", example: "6774e1a0f1a2b3c4d5e6f801" },
                    },
                  },
                },
              },
            },
          },
        },
        400: {
          description: "Invalid measurement ID.",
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
        404: {
          description: "Measurement not found (or belongs to another user).",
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

module.exports = measurementPaths;
