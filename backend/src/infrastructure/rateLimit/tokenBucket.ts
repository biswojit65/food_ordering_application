import type { Redis } from "ioredis";
import { redis as defaultRedis } from "@/infrastructure/redis/redis";
import { RedisKey } from "@/constants";

/**
 * Token-bucket rate limiter backed by Redis.
 *
 * Why token bucket over fixed window?
 *   - Fixed windows double the peak at the boundary (classic "burst at :00").
 *   - Sliding windows need either approximations or expensive sorted-sets.
 *   - Token bucket gives smooth refills AND controlled bursts out of the box.
 *
 * Algorithm (per key):
 *   - Bucket has `capacity` tokens, refills at `refillRate` tokens/sec.
 *   - On request, compute new tokens = min(capacity, tokens + elapsed*rate).
 *   - If tokens >= cost, subtract cost and allow; otherwise reject.
 *   - Persist {tokens, lastRefillMs} with a TTL so idle keys evict.
 *
 * The whole thing runs inside a Lua script so the read-modify-write is
 * atomic across concurrent requests against the same key.
 *
 * Returns the current bucket state so callers can set RateLimit-* headers.
 */

export interface TokenBucketOptions {
  /** Distinct bucket name (prefixed into Redis). Use one per logical lane. */
  bucket: string;
  /** Max tokens — i.e. max burst size. */
  capacity: number;
  /** Refill rate, tokens per second (sustained throughput). */
  refillRate: number;
  /** Optional cost per consume; defaults to 1. */
  cost?: number;
}

export interface TokenBucketResult {
  allowed: boolean;
  /** Remaining whole tokens after this check. */
  remaining: number;
  /** Seconds until at least one token is available (0 if already allowed). */
  retryAfterSec: number;
  /** Bucket capacity (echo of config, handy for headers). */
  limit: number;
}

// KEYS[1] = bucket key
// ARGV[1] = capacity
// ARGV[2] = refillRate (tokens/sec)
// ARGV[3] = nowMs
// ARGV[4] = cost
// ARGV[5] = ttlSec
const LUA_SCRIPT = `
local key         = KEYS[1]
local capacity    = tonumber(ARGV[1])
local refillRate  = tonumber(ARGV[2])
local nowMs       = tonumber(ARGV[3])
local cost        = tonumber(ARGV[4])
local ttlSec      = tonumber(ARGV[5])

local data        = redis.call('HMGET', key, 'tokens', 'ts')
local tokens      = tonumber(data[1])
local ts          = tonumber(data[2])

if tokens == nil then
  tokens = capacity
  ts     = nowMs
end

-- Refill: tokens missed since last touch, clamped to capacity.
local elapsedSec  = math.max(0, (nowMs - ts) / 1000)
tokens            = math.min(capacity, tokens + elapsedSec * refillRate)

local allowed     = 0
local retryAfter  = 0

if tokens >= cost then
  tokens    = tokens - cost
  allowed   = 1
else
  local deficit = cost - tokens
  retryAfter    = math.ceil((deficit / refillRate) * 1000) / 1000
end

redis.call('HMSET', key, 'tokens', tokens, 'ts', nowMs)
redis.call('EXPIRE', key, ttlSec)

return { allowed, tostring(tokens), tostring(retryAfter) }
`;

export class TokenBucketLimiter {
  private readonly client: Redis;
  private readonly opts: Required<TokenBucketOptions>;

  constructor(opts: TokenBucketOptions, client: Redis = defaultRedis) {
    if (opts.capacity <= 0) throw new Error("capacity must be > 0");
    if (opts.refillRate <= 0) throw new Error("refillRate must be > 0");
    this.client = client;
    // Spread-first, then force a defined cost. If `opts.cost` is undefined,
    // the spread would otherwise clobber the default with undefined.
    this.opts = { ...opts, cost: opts.cost ?? 1 };
  }

  /**
   * Consume `cost` tokens for `key`. Returns whether the request is allowed.
   * The Lua block runs atomically on the Redis server — safe under concurrency.
   */
  async consume(key: string, cost = this.opts.cost): Promise<TokenBucketResult> {
    const redisKey = RedisKey.tokenBucket(this.opts.bucket, key);
    // TTL of 2x the time to refill from empty, minimum 60s. Idle buckets evict.
    const ttlSec = Math.max(60, Math.ceil((this.opts.capacity / this.opts.refillRate) * 2));
    const nowMs = Date.now();

    const raw = (await this.client.eval(
      LUA_SCRIPT,
      1,
      redisKey,
      String(this.opts.capacity),
      String(this.opts.refillRate),
      String(nowMs),
      String(cost),
      String(ttlSec),
    )) as [number, string, string];

    const [allowedInt, tokensStr, retryAfterStr] = raw;
    const tokens = parseFloat(tokensStr);
    const retryAfter = parseFloat(retryAfterStr);
    return {
      allowed: allowedInt === 1,
      remaining: Math.max(0, Math.floor(tokens)),
      retryAfterSec: retryAfter,
      limit: this.opts.capacity,
    };
  }
}
