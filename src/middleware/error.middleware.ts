
import type {
  Request,
  Response,
  NextFunction,
  ErrorRequestHandler,
} from "express";

// Custom API error class
export class ApiError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(
    statusCode: number,
    message: string,
    isOperational = true
  ) {
    super(message);

    this.name = "ApiError";
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Centralized error handler
export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  // If response headers have already been sent
  if (res.headersSent) {
    next(error);
    return;
  }

  // Handle ApiError
  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  // Handle other custom errors containing statusCode
  if (
    error instanceof Error &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
  ) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  // Log unexpected errors
  console.error("Unexpected API error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
};
