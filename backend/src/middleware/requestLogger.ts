import type { Request, Response, NextFunction } from "express";
import { logger } from "@/infrastructure/logger/logger";

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const durMs = Number(process.hrtime.bigint() - start) / 1e6;
    const level = res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "http";
    logger.log(level, `${req.method} ${req.originalUrl} ${res.statusCode} ${durMs.toFixed(1)}ms`, {
      correlationId: req.correlationId,
      userId: req.user?.id,
      ua: req.headers["user-agent"],
      ip: req.ip,
    });
  });
  next();
}
