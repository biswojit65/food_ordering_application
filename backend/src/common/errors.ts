import { ErrorCode } from "@/constants";

/**
 * Domain error hierarchy. HTTP status and error code are part of the
 * class, so controllers never translate errors manually.
 */
export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly isOperational = true;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Bad request", details?: unknown) {
    super(400, ErrorCode.BadRequest, message, details);
  }
}
export class UnauthorizedError extends AppError {
  constructor(message = "Unauthorized") {
    super(401, ErrorCode.Unauthorized, message);
  }
}
export class ForbiddenError extends AppError {
  constructor(message = "Forbidden") {
    super(403, ErrorCode.Forbidden, message);
  }
}
export class NotFoundError extends AppError {
  constructor(message = "Not found") {
    super(404, ErrorCode.NotFound, message);
  }
}
export class ConflictError extends AppError {
  constructor(message = "Conflict", details?: unknown) {
    super(409, ErrorCode.Conflict, message, details);
  }
}
export class UnprocessableError extends AppError {
  constructor(message = "Unprocessable", details?: unknown) {
    super(422, ErrorCode.Unprocessable, message, details);
  }
}
export class TooManyRequestsError extends AppError {
  constructor(message = "Too many requests") {
    super(429, ErrorCode.RateLimited, message);
  }
}
