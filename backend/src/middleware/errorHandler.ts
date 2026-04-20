import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "@/common/errors";
import { fail } from "@/common/response";
import { logger } from "@/infrastructure/logger/logger";
import { ErrorCode } from "@/constants";

export function notFoundHandler(_req: Request, res: Response): void {
  fail(res, 404, ErrorCode.NotFound, "Route not found");
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    if (err.status >= 500) {
      logger.error(err.message, { correlationId: req.correlationId, stack: err.stack });
    }
    fail(res, err.status, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    fail(res, 400, ErrorCode.BadRequest, "Validation failed", err.flatten().fieldErrors);
    return;
  }

  const e = err as Error;
  logger.error("unhandled error", {
    correlationId: req.correlationId,
    message: e?.message,
    stack: e?.stack,
  });
  fail(res, 500, ErrorCode.Internal, "Something went wrong");
}
