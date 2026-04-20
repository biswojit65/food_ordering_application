jest.mock("@/infrastructure/redis/redis", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const IoRedisMock = require("ioredis-mock");
  const shared = new IoRedisMock();
  return {
    redis: shared,
    createSubscriber: () => new IoRedisMock(),
    createQueueConnection: () => new IoRedisMock(),
  };
});

import { cacheGet, cacheSet, cached, invalidateTag, cacheDel } from "@/infrastructure/cache/cache";
import { redis } from "@/infrastructure/redis/redis";

describe("cache module", () => {
  afterEach(async () => {
    await redis.flushall();
  });

  it("round-trips get/set with TTL", async () => {
    await cacheSet("key1", { a: 1 }, 60);
    await expect(cacheGet<{ a: number }>("key1")).resolves.toEqual({ a: 1 });
    await cacheDel("key1");
    await expect(cacheGet("key1")).resolves.toBeNull();
  });

  it("returns null for a missing key", async () => {
    await expect(cacheGet("absent")).resolves.toBeNull();
  });

  it("invalidateTag deletes every tagged entry", async () => {
    await cacheSet("a", { x: 1 }, 60, ["group:x"]);
    await cacheSet("b", { x: 2 }, 60, ["group:x"]);
    await cacheSet("c", { x: 3 }, 60, ["group:y"]);

    const purged = await invalidateTag("group:x");
    expect(purged).toBe(2);
    await expect(cacheGet("a")).resolves.toBeNull();
    await expect(cacheGet("b")).resolves.toBeNull();
    await expect(cacheGet<{ x: number }>("c")).resolves.toEqual({ x: 3 });
  });

  it("cached() invokes the loader exactly once on cache hit", async () => {
    const loader = jest.fn().mockResolvedValue({ v: 1 });
    await cached("k", 60, loader);
    await cached("k", 60, loader);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("cached() recomputes after invalidation", async () => {
    const loader = jest
      .fn()
      .mockResolvedValueOnce({ v: 1 })
      .mockResolvedValueOnce({ v: 2 });
    await cached("k2", 60, loader, ["t"]);
    await invalidateTag("t");
    const second = await cached("k2", 60, loader, ["t"]);
    expect(second).toEqual({ v: 2 });
    expect(loader).toHaveBeenCalledTimes(2);
  });
});
