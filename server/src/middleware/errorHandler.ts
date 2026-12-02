import type { NextFunction, Request, Response } from "express";
import type { ApiErrorResponse } from "@socialmax/shared";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, "NOT_FOUND", `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response<ApiErrorResponse>,
  _next: NextFunction,
): void {
  const requestId = req.requestId;

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error({ err, requestId }, err.message);
    }
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
        ...(requestId ? { requestId } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed.",
        details: err.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
        ...(requestId ? { requestId } : {}),
      },
    });
    return;
  }

  if (
    typeof err === "object" &&
    err !== null &&
    "type" in err &&
    (err as { type?: unknown }).type === "entity.parse.failed"
  ) {
    res.status(400).json({
      error: {
        code: "INVALID_JSON",
        message: "Malformed JSON request body.",
        ...(requestId ? { requestId } : {}),
      },
    });
    return;
  }

  if (
    typeof err === "object" &&
    err !== null &&
    "name" in err &&
    (err as { name?: unknown }).name === "MulterError"
  ) {
    const code = (err as { code?: string }).code;
    res.status(400).json({
      error: {
        code: code ?? "UPLOAD_ERROR",
        message:
          code === "LIMIT_FILE_SIZE"
            ? "Uploaded file exceeds the maximum allowed size (50 MB)."
            : "File upload failed.",
        ...(requestId ? { requestId } : {}),
      },
    });
    return;
  }

  logger.error({ err, requestId }, "Unhandled server error");

  const message =
    env.NODE_ENV === "production"
      ? "An unexpected internal error occurred."
      : err instanceof Error
        ? err.message
        : "An unexpected internal error occurred.";

  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message,
      ...(requestId ? { requestId } : {}),
    },
  });
}
