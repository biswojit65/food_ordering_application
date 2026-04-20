import type { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import { redis } from "@/infrastructure/redis/redis";
import { ConflictError } from "@/common/errors";
import { Header, RedisKey, Ttl } from "@/constants";

/**
 * Idempotency-Key middleware. Critical for order placement and payments:
 * if a client retries a POST due to flaky network, we return the original
 * response instead of creating duplicate orders. Keyed by user + key +
 * route + body-hash to prevent cross-route collisions.
 */

export function idempotency(req: Request, res: Response, next: NextFunction): void | Response {
  const key = req.header(Header.IdempotencyKey);
  if (!key) return next();
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(key)) {
    return res.status(400).json({
      ok: false,
      error: { code: "BAD_REQUEST", message: "Invalid Idempotency-Key format" },
    });
  }

  const userId = req.user?.id ?? "anon";
  const bodyHash = crypto
    .createHash("sha256")
    .update(JSON.stringify(req.body ?? {}))
    .digest("hex")
    .slice(0, 16);
  const storeKey = RedisKey.idempotency(userId, req.method, req.originalUrl, key);
  const lockKey = RedisKey.idempotencyLock(userId, req.method, req.originalUrl, key);

  (async () => {
    const cached = await redis.get(storeKey);
    if (cached) {
      const saved = JSON.parse(cached) as {
        status: number;
        bodyHash: string;
        body: unknown;
      };
      if (saved.bodyHash !== bodyHash) {
        throw new ConflictError("Idempotency key reused with different payload");
      }
      return res.status(saved.status).json(saved.body);
    }

    const gotLock = await redis.set(lockKey, "1", "EX", Ttl.idempotencyLock, "NX");
    if (!gotLock) {
      throw new ConflictError("Duplicate request in flight");
    }

    const json = res.json.bind(res);
    res.json = (body: unknown) => {
      redis
        .set(storeKey, JSON.stringify({ status: res.statusCode, bodyHash, body }), "EX", Ttl.idempotency)
        .catch(() => void 0)
        .finally(() => redis.del(lockKey).catch(() => void 0));
      return json(body);
    };
    next();
  })().catch(next);
}
