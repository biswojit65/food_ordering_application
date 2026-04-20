/**
 * Centralised Redis key registry. Every key used anywhere in the app is
 * produced here so we can:
 *   - avoid typos that lead to silent cache misses
 *   - grep for every consumer of a key in one place
 *   - change a namespace without hunting through the codebase
 *
 * Rule of thumb: if you're about to type a `redis.*` call with a literal
 * string, stop and add a helper here instead.
 */

export const RedisPrefix = {
  Cache: "cache:",
  CacheTag: "cache:tag:",
  CacheLock: "cache:lock:",
  AuthAccessBlacklist: "auth:bl:",
  AuthRefreshToken: "auth:refresh:",
  Cart: "cart:",
  OrderLiveLocation: "order:loc:",
  Idempotency: "idem:",
  RateLimit: "rl:",
  TokenBucket: "tb:",
} as const;

export const RedisKey = {
  cache: (key: string) => `${RedisPrefix.Cache}${key}`,
  cacheTag: (tag: string) => `${RedisPrefix.CacheTag}${tag}`,
  cacheLock: (key: string) => `${RedisPrefix.CacheLock}${key}`,
  authBlacklist: (tokenHash: string) => `${RedisPrefix.AuthAccessBlacklist}${tokenHash}`,
  authRefresh: (jti: string) => `${RedisPrefix.AuthRefreshToken}${jti}`,
  cart: (userId: string) => `${RedisPrefix.Cart}${userId}`,
  orderLocation: (orderId: string) => `${RedisPrefix.OrderLiveLocation}${orderId}`,
  idempotency: (userId: string, method: string, url: string, key: string) =>
    `${RedisPrefix.Idempotency}${userId}:${method}:${url}:${key}`,
  idempotencyLock: (userId: string, method: string, url: string, key: string) =>
    `${RedisPrefix.Idempotency}${userId}:${method}:${url}:${key}:lock`,
  rateLimit: (bucket: string, key: string) => `${RedisPrefix.RateLimit}${bucket}:${key}`,
  tokenBucket: (bucket: string, key: string) => `${RedisPrefix.TokenBucket}${bucket}:${key}`,
} as const;

/** TTL constants, all in seconds. */
export const Ttl = {
  cacheListDefault: 60,
  cacheDetailDefault: 120,
  cacheFacetDefault: 300,
  cacheLock: 10,
  orderLocation: 60 * 60,
  idempotency: 24 * 60 * 60,
  idempotencyLock: 30,
  cartDays: 3 * 24 * 60 * 60,
} as const;
