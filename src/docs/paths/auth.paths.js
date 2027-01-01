/**
 * OpenAPI Path Definitions — Authentication
 * ----------------------------------------------------------------------------
 * Documents the two-step OTP registration endpoints under `/api/auth`.
 */

const authPaths = {
  "/api/auth/register": {
    post: {
      tags: ["Authentication"],
      summary: "Step 1: Start registration and generate OTP",
      description:
        "Validates first name, last name, and email, then saves an unverified user (`isVerified: false`) with a dummy 6-digit OTP inside the **`users`** collection and prints the OTP in the server terminal. Call `POST /api/auth/verify-otp` with the terminal OTP to complete verification.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/RegisterRequest",
            },
          },
        },
      },
      responses: {
        200: {
          description: "OTP generated and displayed in the server terminal.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RegisterPendingResponse",
              },
            },
          },
        },
        400: {
          description: "Validation failed (missing or invalid fields / malformed JSON).",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        409: {
          description: "Conflict — an account with this email is already registered.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
              example: {
                success: false,
                message: "An account with this email address is already registered.",
              },
            },
          },
        },
        500: {
          description: "Unexpected internal server error.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
      },
    },
  },

  "/api/auth/resend-otp": {
    post: {
      tags: ["Authentication"],
      summary: "Regenerate and resend OTP",
      description:
        "Invalidates the previous OTP and generates a fresh 6-digit OTP displayed in the server terminal. Enforces a **30-second cooldown** and a **maximum of 3 resends** per pending signup session (15-minute session window).",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/ResendOtpRequest",
            },
          },
        },
      },
      responses: {
        200: {
          description: "New OTP generated and printed in the server terminal.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ResendOtpResponse",
              },
            },
          },
        },
        400: {
          description: "No pending registration found, session expired, or validation error.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        409: {
          description: "Conflict — an account with this email is already registered.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        429: {
          description: "Cooldown active or maximum resend limit reached.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
              example: {
                success: false,
                message: "Please wait 24 second(s) before requesting a new OTP.",
              },
            },
          },
        },
        500: {
          description: "Unexpected internal server error.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
      },
    },
  },

  "/api/auth/verify-otp": {
    post: {
      tags: ["Authentication"],
      summary: "Step 2: Verify OTP and save user to MongoDB",
      description:
        "Checks the 6-digit OTP displayed in the server terminal against the unverified user in **`users`**. On match, sets `isVerified: true` and removes all temporary OTP fields.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/VerifyOtpRequest",
            },
          },
        },
      },
      responses: {
        201: {
          description: "OTP verified and user saved to MongoDB.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/VerifyOtpSuccessResponse",
              },
            },
          },
        },
        400: {
          description: "Invalid/expired OTP, missing pending registration, or validation error.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
              example: {
                success: false,
                message: "Invalid OTP. Please check your terminal and try again.",
              },
            },
          },
        },
        409: {
          description: "Conflict — an account with this email was already verified.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        500: {
          description: "Unexpected internal server error.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
      },
    },
  },

  "/api/auth/login": {
    post: {
      tags: ["Authentication"],
      summary: "Login Step 1: Request login OTP",
      description:
        "Checks that a **verified** account exists for the provided email, enforces a **30-second cooldown**, generates a fresh 6-digit login OTP, stores it temporarily on the user document in `users`, and prints it in the server terminal.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/ResendOtpRequest",
            },
          },
        },
      },
      responses: {
        200: {
          description: "Login OTP generated and displayed in the server terminal.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/LoginOtpResponse",
              },
            },
          },
        },
        400: {
          description: "Validation failed (missing or invalid email).",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        404: {
          description: "No verified account found with this email address.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
              example: {
                success: false,
                message:
                  "No verified account found with this email address. Please register first.",
              },
            },
          },
        },
        429: {
          description: "Cooldown active — wait before requesting another login OTP.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        500: {
          description: "Unexpected internal server error.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
      },
    },
  },

  "/api/auth/verify-login-otp": {
    post: {
      tags: ["Authentication"],
      summary: "Login Step 2: Verify login OTP",
      description:
        "Verifies the 6-digit login OTP shown in the server terminal (checks expiry and max 5 wrong attempts). On match, clears the temporary OTP fields from `users` and completes login.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/VerifyOtpRequest",
            },
          },
        },
      },
      responses: {
        200: {
          description: "Login successful.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/LoginSuccessResponse",
              },
            },
          },
        },
        400: {
          description: "Invalid/expired/locked OTP or validation error.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        404: {
          description: "No verified account found with this email address.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        500: {
          description: "Unexpected internal server error.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
      },
    },
  },
};

module.exports = authPaths;
