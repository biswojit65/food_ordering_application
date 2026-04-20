import { redis } from "@/infrastructure/redis/redis";
import { logger } from "@/infrastructure/logger/logger";
import { RedisKey, Ttl } from "@/constants";

/**
 * Cache wrapper with TTL + tag invalidation. Tag sets store member keys so
 * a single `invalidateTag` clears everything related.
 */

export async function cacheGet<T>(key: string): Promise<T | null> {
  const raw = await redis.get(RedisKey.cache(key));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function cacheSet<T>(
  key: string,
  value: T,
  ttlSeconds: number,
  tags: string[] = [],
): Promise<void> {
  const full = RedisKey.cache(key);
  const payload = JSON.stringify(value);
  const pipe = redis.pipeline();
  pipe.set(full, payload, "EX", ttlSeconds);
  for (const tag of tags) {
    const tagKey = RedisKey.cacheTag(tag);
    pipe.sadd(tagKey, full);
    pipe.expire(tagKey, ttlSeconds + 60);
  }
  await pipe.exec();
}

export async function cacheDel(key: string): Promise<void> {
  await redis.del(RedisKey.cache(key));
}

export async function invalidateTag(tag: string): Promise<number> {
  const tagKey = RedisKey.cacheTag(tag);
  const members = await redis.smembers(tagKey);
  if (members.length === 0) return 0;
  const pipe = redis.pipeline();
  members.forEach((m) => pipe.del(m));
  pipe.del(tagKey);
  await pipe.exec();
  logger.debug("cache tag invalidated", { tag, count: members.length });
  return members.length;
}

/**
 * Stampede-safe `get or compute`. A short lock prevents multiple workers
 * from recomputing simultaneously on cache miss.
 */
export async function cached<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
  tags: string[] = [],
): Promise<T> {
  const hit = await cacheGet<T>(key);
  if (hit !== null) return hit;

  const lockKey = RedisKey.cacheLock(key);
  const gotLock = await redis.set(lockKey, "1", "EX", Ttl.cacheLock, "NX");
  if (!gotLock) {
    await new Promise((r) => setTimeout(r, 80));
    const second = await cacheGet<T>(key);
    if (second !== null) return second;
  }

  try {
    const value = await loader();
    await cacheSet(key, value, ttlSeconds, tags);
    return value;
  } finally {
    if (gotLock) await redis.del(lockKey);
  }
}
