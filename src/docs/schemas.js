/**
 * OpenAPI Reusable Component Schemas
 * ----------------------------------------------------------------------------
 * Centralizes all request/response data shapes referenced across Swagger path
 * definitions (DRY principle). Updating a schema here automatically updates
 * every endpoint documentation block that references it.
 */

const schemas = {
  /**
   * Step 1 request body: start registration and generate a terminal OTP.
   */
  RegisterRequest: {
    type: "object",
    required: ["firstName", "lastName", "email"],
    properties: {
      firstName: {
        type: "string",
        minLength: 2,
        maxLength: 50,
        example: "John",
        description: "User's first name (2 to 50 characters).",
      },
      lastName: {
        type: "string",
        minLength: 2,
        maxLength: 50,
        example: "Doe",
        description: "User's last name (2 to 50 characters).",
      },
      email: {
        type: "string",
        format: "email",
        example: "john.doe@example.com",
        description: "Unique email address used for registration.",
      },
    },
  },

  /**
   * Step 1 success response: OTP was generated and printed in the server terminal.
   */
  RegisterPendingResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example:
          "OTP generated and displayed in the server terminal. Please verify OTP to complete registration.",
      },
      data: {
        type: "object",
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "john.doe@example.com",
          },
          expiresInMinutes: {
            type: "integer",
            example: 5,
            description: "Number of minutes before the pending OTP expires.",
          },
          resendCooldownSeconds: {
            type: "integer",
            example: 30,
            description: "Seconds to wait before calling resend-otp.",
          },
        },
      },
    },
  },

  /**
   * Resend OTP request body: only email is required while the pending session is active.
   */
  ResendOtpRequest: {
    type: "object",
    required: ["email"],
    properties: {
      email: {
        type: "string",
        format: "email",
        example: "john.doe@example.com",
        description: "Email address used during registration.",
      },
    },
  },

  /**
   * Resend OTP success response.
   */
  ResendOtpResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "A new OTP has been generated and displayed in the server terminal.",
      },
      data: {
        type: "object",
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "john.doe@example.com",
          },
          expiresInMinutes: {
            type: "integer",
            example: 5,
          },
          resendCooldownSeconds: {
            type: "integer",
            example: 30,
          },
          resendsRemaining: {
            type: "integer",
            example: 2,
            description: "Remaining OTP resends allowed for this pending signup.",
          },
        },
      },
    },
  },

  /**
   * Step 2 request body: submit the 6-digit OTP displayed in the terminal.
   */
  VerifyOtpRequest: {
    type: "object",
    required: ["email", "otp"],
    properties: {
      email: {
        type: "string",
        format: "email",
        example: "john.doe@example.com",
        description: "Email address used during registration.",
      },
      otp: {
        type: "string",
        pattern: "^\\d{6}$",
        example: "482913",
        description: "6-digit dummy OTP shown in the server terminal.",
      },
    },
  },

  /**
   * Verified user object saved in MongoDB after successful OTP verification.
   */
  RegisteredUser: {
    type: "object",
    properties: {
      id: {
        type: "string",
        example: "6774d2c9f1a2b3c4d5e6f789",
        description: "MongoDB document identifier for the created user.",
      },
      firstName: {
        type: "string",
        example: "John",
      },
      lastName: {
        type: "string",
        example: "Doe",
      },
      email: {
        type: "string",
        format: "email",
        example: "john.doe@example.com",
      },
      isVerified: {
        type: "boolean",
        example: true,
        description: "Always true because users are stored only after OTP verification.",
      },
      createdAt: {
        type: "integer",
        format: "int64",
        example: 1798803000000,
        description: "Unix epoch timestamp in milliseconds.",
      },
    },
  },

  /**
   * Step 2 success response returned after the user is saved in MongoDB.
   */
  VerifyOtpSuccessResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example:
          "OTP verified successfully. User has been registered and saved to the database.",
      },
      data: {
        type: "object",
        properties: {
          user: {
            $ref: "#/components/schemas/RegisteredUser",
          },
          token: {
            type: "string",
            example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
            description: "Signed JWT access token for protected routes.",
          },
        },
      },
    },
  },

  /**
   * Standard success response returned by POST /api/auth/login.
   */
  LoginOtpResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example:
          "Login OTP generated and displayed in the server terminal. Please verify OTP to log in.",
      },
      data: {
        type: "object",
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "john.doe@example.com",
          },
          expiresInMinutes: {
            type: "integer",
            example: 5,
          },
          resendCooldownSeconds: {
            type: "integer",
            example: 30,
          },
        },
      },
    },
  },

  /**
   * Standard success response returned by POST /api/auth/verify-login-otp.
   */
  LoginSuccessResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Login successful.",
      },
      data: {
        type: "object",
        properties: {
          user: {
            $ref: "#/components/schemas/RegisteredUser",
          },
          token: {
            type: "string",
            example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
            description: "Signed JWT access token for protected routes.",
          },
        },
      },
    },
  },

  /**
   * Single GPS corner coordinate submitted by the map UI.
   */
  GeoPoint: {
    type: "object",
    required: ["lat", "lng"],
    properties: {
      lat: { type: "number", example: 12.8886, description: "Latitude (-90 to 90)." },
      lng: { type: "number", example: 100.8727, description: "Longitude (-180 to 180)." },
    },
  },

  /**
   * Optional notes metadata attached to a land measurement.
   * All nested fields are optional and default to empty strings.
   */
  MeasurementNotes: {
    type: "object",
    properties: {
      ownerName: {
        type: "string",
        maxLength: 100,
        example: "Ramesh Patel",
        description: "Optional owner name.",
      },
      surveyNumber: {
        type: "string",
        maxLength: 100,
        example: "SR-104/A",
        description: "Optional survey / plot number.",
      },
      text: {
        type: "string",
        maxLength: 500,
        example: "Corner plot near main road",
        description: "Optional free-text notes.",
      },
    },
  },

  /**
   * Request body for POST /api/measurements.
   * Accepts frontend-calculated geometry & measurement values directly.
   * Owner userId is read from the Bearer JWT token automatically.
   */
  CreateMeasurementRequest: {
    type: "object",
    required: ["name", "coordinates", "center", "perimeterMeters", "areaSqMeters"],
    properties: {
      name: {
        type: "string",
        minLength: 2,
        maxLength: 100,
        example: "North Farm",
      },
      mode: {
        type: "string",
        enum: ["tap_points"],
        default: "tap_points",
        description: 'Capture mode. Only "tap_points" is active; "walk_gps" is pending.',
        example: "tap_points",
      },
      preferredUnit: {
        type: "string",
        enum: [
          "sqMeters",
          "sqFeet",
          "sqYards",
          "acres",
          "hectares",
          "bigha",
          "guntha",
          "cent",
        ],
        default: "sqMeters",
        description: "Optional display unit selected by the user on the frontend.",
        example: "bigha",
      },
      notes: {
        $ref: "#/components/schemas/MeasurementNotes",
      },
      coordinates: {
        type: "array",
        minItems: 3,
        description: "Polygon ring of [lng, lat] pairs (auto-closed if last != first).",
        example: [
          [100.8727, 12.8886],
          [100.8733, 12.8886],
          [100.8733, 12.8894],
          [100.8727, 12.8894],
          [100.8727, 12.8886],
        ],
      },
      center: {
        $ref: "#/components/schemas/GeoPoint",
      },
      perimeterMeters: {
        type: "number",
        example: 307.98,
        description: "Total perimeter in meters calculated by the frontend library.",
      },
      areaSqMeters: {
        type: "number",
        example: 5785.35,
        description: "Total area in square meters calculated by the frontend library.",
      },
    },
  },

  /**
   * Shared measurement fields stored & returned for Land Area (`measurements`).
   */
  MeasurementResultData: {
    type: "object",
    properties: {
      mode: { type: "string", example: "tap_points" },
      preferredUnit: { type: "string", example: "bigha" },
      notes: {
        $ref: "#/components/schemas/MeasurementNotes",
      },
      segments: {
        type: "integer",
        example: 4,
        description: "Total number of polygon sides/segments (e.g., 4 for a square).",
      },
      totalDistance: {
        type: "object",
        properties: {
          meters: { type: "number", example: 307.98 },
          ft: { type: "number", example: 1010.43 },
          km: { type: "number", example: 0.308 },
          mi: { type: "number", example: 0.1914 },
        },
      },
      area: {
        type: "object",
        properties: {
          sqMeters: { type: "number", example: 5785.35 },
          sqFeet: { type: "number", example: 62272.99 },
          sqYards: { type: "number", example: 6919.22 },
          acres: { type: "number", example: 1.4296 },
          hectares: { type: "number", example: 0.5785 },
          bigha: { type: "number", example: 3.574 },
          guntha: { type: "number", example: 57.1836 },
          cent: { type: "number", example: 142.9591 },
        },
      },
      center: {
        $ref: "#/components/schemas/GeoPoint",
      },
      geometry: {
        type: "object",
        properties: {
          type: { type: "string", example: "Polygon" },
          coordinates: {
            type: "array",
            example: [
              [
                [100.8727, 12.8886],
                [100.8733, 12.8886],
                [100.8733, 12.8894],
                [100.8727, 12.8894],
                [100.8727, 12.8886],
              ],
            ],
          },
        },
      },
    },
  },

  /**
   * Request body for POST /api/distance-measurements.
   */
  CreateDistanceMeasurementRequest: {
    type: "object",
    required: ["name", "coordinates", "totalDistanceMeters"],
    properties: {
      name: {
        type: "string",
        minLength: 2,
        maxLength: 100,
        example: "Road Fence Line",
      },
      notes: {
        $ref: "#/components/schemas/MeasurementNotes",
      },
      coordinates: {
        type: "array",
        minItems: 2,
        description: "Open LineString path of [lng, lat] pairs (at least 2 points).",
        example: [
          [100.8727, 12.8886],
          [100.8733, 12.8886],
          [100.8733, 12.8894],
        ],
      },
      totalDistanceMeters: {
        type: "number",
        example: 154,
        description: "Total path distance in meters calculated by the frontend library.",
      },
    },
  },

  /**
   * Stored & returned fields for Distance Measurement (`distance_measurements`).
   */
  DistanceMeasurementResultData: {
    type: "object",
    properties: {
      id: { type: "string", example: "6b37701207aa41b7d3f9c201" },
      userId: { type: "string", example: "6b376b270fa1b71a1095c8b6" },
      name: { type: "string", example: "Road Fence Line" },
      notes: { $ref: "#/components/schemas/MeasurementNotes" },
      segments: {
        type: "integer",
        example: 2,
        description: "Total line segments (coordinates.length - 1).",
      },
      totalDistance: {
        type: "object",
        properties: {
          meters: { type: "number", example: 154 },
          ft: { type: "number", example: 505.25 },
          km: { type: "number", example: 0.154 },
          mi: { type: "number", example: 0.0957 },
        },
      },
      geometry: {
        type: "object",
        properties: {
          type: { type: "string", example: "LineString" },
          coordinates: {
            type: "array",
            example: [
              [100.8727, 12.8886],
              [100.8733, 12.8886],
              [100.8733, 12.8894],
            ],
          },
        },
      },
    },
  },

  DistanceMeasurementItemResponse: {
    type: "object",
    properties: {
      success: { type: "boolean", example: true },
      message: { type: "string", example: "Distance measurement saved successfully." },
      data: {
        type: "object",
        properties: {
          distanceMeasurement: {
            $ref: "#/components/schemas/DistanceMeasurementResultData",
          },
        },
      },
    },
  },

  DistanceMeasurementListResponse: {
    type: "object",
    properties: {
      success: { type: "boolean", example: true },
      message: { type: "string", example: "Distance measurements fetched successfully." },
      data: {
        type: "object",
        properties: {
          count: { type: "integer", example: 1 },
          distanceMeasurements: {
            type: "array",
            items: {
              $ref: "#/components/schemas/DistanceMeasurementResultData",
            },
          },
        },
      },
    },
  },

  MeasurementItemResponse: {
    type: "object",
    properties: {
      success: { type: "boolean", example: true },
      message: { type: "string", example: "Measurement saved successfully." },
      data: {
        type: "object",
        properties: {
          measurement: {
            allOf: [
              {
                type: "object",
                properties: {
                  id: { type: "string", example: "6774e1a0f1a2b3c4d5e6f801" },
                  userId: { type: "string", example: "6774d2c9f1a2b3c4d5e6f789" },
                  name: { type: "string", example: "Area 1" },
                },
              },
              { $ref: "#/components/schemas/MeasurementResultData" },
            ],
          },
        },
      },
    },
  },

  MeasurementListResponse: {
    type: "object",
    properties: {
      success: { type: "boolean", example: true },
      message: { type: "string", example: "Measurements fetched successfully." },
      data: {
        type: "object",
        properties: {
          count: { type: "integer", example: 1 },
          measurements: {
            type: "array",
            items: { $ref: "#/components/schemas/MeasurementResultData" },
          },
        },
      },
    },
  },

  GpsPhotoStampData: {
    type: "object",
    properties: {
      id: { type: "string", example: "6b37750007aa41b7d3f9c301" },
      userId: { type: "string", example: "6b376b270fa1b71a1095c8b6" },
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
        example: "classic_bar",
      },
      image: {
        type: "object",
        properties: {
          dataUrl: {
            type: "string",
            example: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ...",
          },
          mimeType: { type: "string", example: "image/jpeg" },
          originalSizeBytes: { type: "integer", example: 24500 },
          compressedSizeBytes: { type: "integer", example: 11200 },
          compressionSavingsPercent: { type: "number", example: 54.29 },
          isDummy: { type: "boolean", example: true },
        },
      },
      capturedAt: {
        type: "integer",
        format: "int64",
        example: 1798803000000,
        description: "Unix epoch timestamp in milliseconds.",
      },
    },
  },

  GpsPhotoStampItemResponse: {
    type: "object",
    properties: {
      success: { type: "boolean", example: true },
      message: { type: "string", example: "GPS photo stamp saved successfully." },
      data: {
        type: "object",
        properties: {
          photoStamp: { $ref: "#/components/schemas/GpsPhotoStampData" },
        },
      },
    },
  },

  GpsPhotoStampListResponse: {
    type: "object",
    properties: {
      success: { type: "boolean", example: true },
      message: { type: "string", example: "GPS photo stamps fetched successfully." },
      data: {
        type: "object",
        properties: {
          count: { type: "integer", example: 1 },
          photoStamps: {
            type: "array",
            items: { $ref: "#/components/schemas/GpsPhotoStampData" },
          },
        },
      },
    },
  },

  /**
   * Standard success response returned by GET /api/health.
   */
  HealthSuccessResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "GPS Land Backend API is running smoothly.",
      },
      data: {
        type: "object",
        properties: {
          status: {
            type: "string",
            example: "OK",
          },
          timestamp: {
            type: "integer",
            format: "int64",
            example: 1798803000000,
            description: "Unix epoch timestamp in milliseconds.",
          },
        },
      },
    },
  },

  /**
   * Standard error response returned across all endpoints on failure.
   */
  ErrorResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: false,
      },
      message: {
        type: "string",
        example: "Validation failed.",
      },
      errors: {
        type: "array",
        items: {
          type: "string",
        },
        example: [
          "First name is required.",
          "Please provide a valid email address.",
        ],
        description: "Optional list of field-level validation error messages.",
      },
    },
  },
};

module.exports = schemas;
