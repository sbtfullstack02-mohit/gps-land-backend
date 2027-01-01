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
        type: "string",
        format: "date-time",
        example: "2027-01-01T06:15:00.000Z",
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
            type: "string",
            format: "date-time",
            example: "2027-01-01T06:15:00.000Z",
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
