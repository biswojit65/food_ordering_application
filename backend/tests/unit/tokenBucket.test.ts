import IoRedisMock from "ioredis-mock";
import type { Redis } from "ioredis";
import { TokenBucketLimiter } from "@/infrastructure/rateLimit/tokenBucket";

const redis = new IoRedisMock() as unknown as Redis;

beforeEach(async () => {
  await redis.flushall();
});

describe("TokenBucketLimiter", () => {
  it("rejects misconfiguration early", () => {
    expect(
      () => new TokenBucketLimiter({ bucket: "cfg", capacity: 0, refillRate: 1 }, redis),
    ).toThrow();
    expect(
      () => new TokenBucketLimiter({ bucket: "cfg", capacity: 5, refillRate: 0 }, redis),
    ).toThrow();
  });

  it("allows up to `capacity` requests, then rejects until refill", async () => {
    const limiter = new TokenBucketLimiter(
      { bucket: "capacity", capacity: 3, refillRate: 1 },
      redis,
    );

    const first = await limiter.consume("k");
    const second = await limiter.consume("k");
    const third = await limiter.consume("k");
    const fourth = await limiter.consume("k");

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(true);
    expect(fourth.allowed).toBe(false);
    expect(fourth.retryAfterSec).toBeGreaterThan(0);
    expect(fourth.limit).toBe(3);
  });

  it("isolates state between distinct keys", async () => {
    const limiter = new TokenBucketLimiter(
      { bucket: "isolation", capacity: 1, refillRate: 1 },
      redis,
    );
    await limiter.consume("alice"); // burns alice
    const bob = await limiter.consume("bob");
    expect(bob.allowed).toBe(true);
  });

  it("refills smoothly over time", async () => {
    const limiter = new TokenBucketLimiter(
      { bucket: "refill", capacity: 2, refillRate: 1 },
      redis,
    );
    await limiter.consume("k");
    await limiter.consume("k");
    const exhausted = await limiter.consume("k");
    expect(exhausted.allowed).toBe(false);

    // Freeze-and-advance the clock instead of wall-clock sleep.
    const realNow = Date.now();
    const spy = jest.spyOn(Date, "now").mockReturnValue(realNow + 1500);
    try {
      const refilled = await limiter.consume("k");
      expect(refilled.allowed).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });

  it("honors a custom cost per request", async () => {
    const limiter = new TokenBucketLimiter(
      { bucket: "cost", capacity: 10, refillRate: 1 },
      redis,
    );
    const heavy = await limiter.consume("k", 10);
    expect(heavy.allowed).toBe(true);
    expect(heavy.remaining).toBe(0);

    const next = await limiter.consume("k", 1);
    expect(next.allowed).toBe(false);
  });

  it("reports Retry-After proportional to refill rate", async () => {
    const limiter = new TokenBucketLimiter(
      { bucket: "retry-after", capacity: 1, refillRate: 0.5 }, // 1 token per 2 seconds
      redis,
    );
    // Pin the clock so elapsed is exactly zero between the two calls.
    const t0 = Date.now();
    const spy = jest.spyOn(Date, "now").mockReturnValue(t0);
    try {
      await limiter.consume("k"); // drains
      const rejected = await limiter.consume("k");
      expect(rejected.allowed).toBe(false);
      // 1 token needed at 0.5 tok/sec with 0 elapsed → 2s wait.
      expect(rejected.retryAfterSec).toBeGreaterThanOrEqual(1.5);
      expect(rejected.retryAfterSec).toBeLessThanOrEqual(2.5);
    } finally {
      spy.mockRestore();
    }
  });
});
