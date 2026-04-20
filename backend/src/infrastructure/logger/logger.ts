import winston from "winston";
import { env } from "@/config/env";

const { combine, timestamp, printf, colorize, errors, splat, json } = winston.format;

const consoleFormat = printf(({ level, message, timestamp: ts, correlationId, ...rest }) => {
  const cid = correlationId ? ` [cid=${correlationId}]` : "";
  const extras = Object.keys(rest).length ? ` ${JSON.stringify(rest)}` : "";
  return `${ts} ${level}${cid} ${message}${extras}`;
});

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  format: combine(errors({ stack: true }), splat(), timestamp()),
  defaultMeta: { service: "swift-eats-backend" },
  transports: [
    new winston.transports.Console({
      format:
        env.NODE_ENV === "production"
          ? combine(timestamp(), json())
          : combine(colorize({ all: true }), timestamp({ format: "HH:mm:ss.SSS" }), consoleFormat),
    }),
  ],
});

export function childLogger(bindings: Record<string, unknown>) {
  return logger.child(bindings);
}
