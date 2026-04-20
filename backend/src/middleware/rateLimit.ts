import type { Request, Response, NextFunction, RequestHandler } from "express";
import { TokenBucketLimiter, type TokenBucketOptions } from "@/infrastructure/rateLimit/tokenBucket";
import { env } from "@/config/env";
import { ErrorCode } from "@/constants";

type KeyFn = (req: Request) => string;

export interface RateLimitMiddlewareOptions extends TokenBucketOptions {
  /** Resolve the per-request key (defaults to user id → IP → "anon"). */
  keyGenerator?: KeyFn;
  /** Tokens this specific request consumes (e.g. 5 for an expensive endpoint). */
  cost?: number;
  /** Message returned on limit. */
  message?: string;
}

function defaultKey(req: Request): string {
  return req.user?.id ?? req.ip ?? "anon";
}

/**
 * Build a token-bucket middleware. One limiter instance per Express route tree;
 * the Redis state is the source of truth across instances.
 */
export function tokenBucketMiddleware(opts: RateLimitMiddlewareOptions): RequestHandler {
  const limiter = new TokenBucketLimiter({
    bucket: opts.bucket,
    capacity: opts.capacity,
    refillRate: opts.refillRate,
    cost: opts.cost,
  });
  const keyFn = opts.keyGenerator ?? defaultKey;
  const message = opts.message ?? "Too many requests";

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = keyFn(req);
      const result = await limiter.consume(key, opts.cost);

      res.setHeader("RateLimit-Limit", String(result.limit));
      res.setHeader("RateLimit-Remaining", String(result.remaining));
      res.setHeader("RateLimit-Policy", `${result.limit};w=${opts.capacity / opts.refillRate}`);

      if (!result.allowed) {
        const retryAfter = Math.max(1, Math.ceil(result.retryAfterSec));
        res.setHeader("Retry-After", String(retryAfter));
        return res.status(429).json({
          ok: false,
          error: { code: ErrorCode.RateLimited, message },
        });
      }
      next();
    } catch (err) {
      // Fail open: don't block traffic if Redis blips. Log via standard chain.
      next(err);
    }
  };
}

/**
 * General API limiter. `RATE_LIMIT_MAX` controls capacity; refill is derived so
 * that the bucket refills from empty in `RATE_LIMIT_WINDOW_MS`. That keeps the
 * feel identical to the old fixed-window setting while smoothing the boundary.
 *
 * Example: MAX=120, WINDOW=60_000 → capacity 120, refill 2 tokens/sec.
 */
export const apiLimiter = tokenBucketMiddleware({
  bucket: "api",
  capacity: env.RATE_LIMIT_MAX,
  refillRate: env.RATE_LIMIT_MAX / (env.RATE_LIMIT_WINDOW_MS / 1000),
  message: "Too many requests — please slow down.",
});

/**
 * Tight lane for `/auth/*`. Capacity = 20 bursts, sustained 20 req / 15min
 * (~0.022 rps). Credential-stuffing defense.
 */
export const authLimiter = tokenBucketMiddleware({
  bucket: "auth",
  capacity: 20,
  refillRate: 20 / (15 * 60),
  keyGenerator: (req) => `${req.ip ?? "anon"}:${(req.body?.email as string) ?? ""}`,
  message: "Too many auth attempts — try again later.",
});
