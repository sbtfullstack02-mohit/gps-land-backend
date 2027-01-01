/**
 * OpenAPI Path Definitions — GPS Photo Stamp
 * ----------------------------------------------------------------------------
 * Documents all endpoints under `/api/gps-photo-stamps` with Swagger UI
 * `multipart/form-data` support and a dropdown for the 6 stamp styles.
 */

const gpsPhotoStampPaths = {
  "/api/gps-photo-stamps": {
    post: {
      tags: ["GPS Photo Stamp"],
      summary: "Compress and save a GPS photo stamp (Private)",
      description:
        "Requires Bearer JWT. Accepts optional image upload (`multipart/form-data`), compresses it to JPEG with `sharp`, and saves the compressed image, `stampStyle` (default: `classic_bar`), and `capturedAt` timestamp in MongoDB `gps_photo_stamps`. If no file is uploaded, a dummy placeholder image is generated automatically for testing.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: false,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              properties: {
                image: {
                  type: "string",
                  format: "binary",
                  description:
                    "Optional photo file (JPEG/PNG/WebP, max 10 MB). Leave empty to use a dummy image.",
                },
                stampStyle: {
                  type: "string",
                  enum: [
                    "classic_bar",
                    "compact_card",
                    "survey_report",
                    "minimal_line",
                    "map_details",
                    "top_banner",
                  ],
                  default: "classic_bar",
                  description: "Stamp layout style (default: classic_bar).",
                },
                capturedAt: {
                  type: "integer",
                  format: "int64",
                  example: 1798803000000,
                  description:
                    "Optional capture Unix timestamp in milliseconds (defaults to current time).",
                },
              },
            },
          },
        },
      },
      responses: {
        201: {
          description: "GPS photo stamp compressed and saved successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/GpsPhotoStampItemResponse",
              },
            },
          },
        },
        400: {
          description: "Validation failed or invalid image file.",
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
      tags: ["GPS Photo Stamp"],
      summary: "List logged-in user's saved GPS photo stamps (Private)",
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: "GPS photo stamps fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/GpsPhotoStampListResponse",
              },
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
      },
    },
  },

  "/api/gps-photo-stamps/{id}": {
    get: {
      tags: ["GPS Photo Stamp"],
      summary: "Get one saved GPS photo stamp (Private)",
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
          description: "GPS photo stamp fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/GpsPhotoStampItemResponse",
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
          description: "GPS photo stamp not found.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
      },
    },

    delete: {
      tags: ["GPS Photo Stamp"],
      summary: "Delete one saved GPS photo stamp (Private)",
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
          description: "GPS photo stamp deleted successfully.",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: {
                    type: "string",
                    example: "GPS photo stamp deleted successfully.",
                  },
                  data: {
                    type: "object",
                    properties: {
                      id: { type: "string", example: "6b37750007aa41b7d3f9c301" },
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
          description: "GPS photo stamp not found.",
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

module.exports = gpsPhotoStampPaths;
