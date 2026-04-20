import express, { Application } from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import hpp from "hpp";
import { env } from "@/config/env";
import { correlationId } from "@/middleware/correlationId";
import { requestLogger } from "@/middleware/requestLogger";
import { notFoundHandler, errorHandler } from "@/middleware/errorHandler";
import { apiLimiter } from "@/middleware/rateLimit";
import { mountRoutes } from "@/modules/routes";

export function createApp(): Application {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  // ---- security ----
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
  app.use(
    cors({
      origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN.split(","),
      credentials: true,
      exposedHeaders: ["X-Request-Id"],
    }),
  );
  app.use(hpp());

  // ---- parsing ----
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));
  app.use(cookieParser());

  // ---- observability ----
  app.use(correlationId);
  app.use(requestLogger);

  // ---- rate limiting (global) ----
  app.use("/api", apiLimiter);

  // ---- routes ----
  mountRoutes(app);

  // ---- 404 + errors ----
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
