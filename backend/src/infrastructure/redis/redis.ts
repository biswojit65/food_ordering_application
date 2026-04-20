import IORedis, { Redis } from "ioredis";
import { env } from "@/config/env";
import { logger } from "@/infrastructure/logger/logger";

/** Primary client — used for app-level caching and pub/sub publish. */
export const redis: Redis = new IORedis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: true,
  lazyConnect: false,
});

redis.on("error", (err) => logger.error("redis error", { err: err.message }));
redis.on("connect", () => logger.info("redis connected"));

/** Dedicated subscriber connection (ioredis requires subscribe clients to be isolated). */
export function createSubscriber(): Redis {
  return new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });
}

/** BullMQ needs a connection factory — never share the primary client with queues. */
export function createQueueConnection(): Redis {
  return new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null, enableReadyCheck: false });
}
