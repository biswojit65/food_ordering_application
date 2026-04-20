/**
 * Shared jest.mock factories. Import this from a `beforeAll` or apply via
 * `jest.mock("...")` with an inline factory in a spec when you want fine-grained
 * control per test file.
 */

import type { Redis } from "ioredis";

/**
 * Returns an ioredis-mock instance. Spec files opt-in with:
 *   jest.mock("@/infrastructure/redis/redis", () => {
 *     const { buildMockRedis } = jest.requireActual("../../tests/setup/mocks");
 *     return buildMockRedis();
 *   });
 */
export function buildMockRedis(): {
  redis: Redis;
  createSubscriber: () => Redis;
  createQueueConnection: () => Redis;
} {
  // Lazy require to keep the mock tree-shakable in specs that don't need it.
  const IoRedisMock = require("ioredis-mock") as new () => Redis;
  const shared = new IoRedisMock();
  return {
    redis: shared,
    createSubscriber: () => new IoRedisMock(),
    createQueueConnection: () => new IoRedisMock(),
  };
}
