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

import { tokenBucketMiddleware } from "@/middleware/rateLimit";
import { redis } from "@/infrastructure/redis/redis";

type Res = {
  statusCode: number;
  headers: Record<string, string>;
  body?: unknown;
  setHeader: jest.Mock;
  status: jest.Mock;
  json: jest.Mock;
  _onResponse?: () => void;
};

function buildRes(): Res {
  const res = { statusCode: 200, headers: {} } as Res;
  res.setHeader = jest.fn((k: string, v: string) => {
    res.headers[k] = v;
  });
  res.status = jest.fn(function (this: Res, code: number) {
    this.statusCode = code;
    return this;
  }) as unknown as jest.Mock;
  res.json = jest.fn(function (this: Res, b: unknown) {
    this.body = b;
    this._onResponse?.();
    return this;
  }) as unknown as jest.Mock;
  return res;
}

/**
 * Resolve when the middleware either calls next() or short-circuits by
 * sending a response directly (the 429 path).
 */
function runMw(
  mw: import("express").RequestHandler,
  req: import("express").Request,
  res: Res,
): Promise<unknown> {
  return new Promise<unknown>((resolve) => {
    let settled = false;
    const done = (err?: unknown) => {
      if (settled) return;
      settled = true;
      resolve(err);
    };
    res._onResponse = () => done(undefined);
    void mw(req, res as unknown as import("express").Response, (err?: unknown) => done(err));
  });
}

describe("tokenBucketMiddleware", () => {
  afterEach(async () => {
    await redis.flushall();
  });

  it("lets requests through while tokens remain and sets RateLimit-* headers", async () => {
    const mw = tokenBucketMiddleware({
      bucket: "test-a",
      capacity: 2,
      refillRate: 1,
      keyGenerator: () => "ip:1",
    });
    const req = {} as import("express").Request;
    const res = buildRes();
    const err = await runMw(mw, req, res);
    expect(err).toBeUndefined();
    expect(res.headers["RateLimit-Limit"]).toBe("2");
    expect(res.headers["RateLimit-Remaining"]).toBeDefined();
  });

  it("responds with 429 + Retry-After once the bucket is empty", async () => {
    const mw = tokenBucketMiddleware({
      bucket: "test-b",
      capacity: 1,
      refillRate: 1,
      keyGenerator: () => "ip:2",
    });
    const req = {} as import("express").Request;

    // First consumes the one token.
    await runMw(mw, req, buildRes());

    const res2 = buildRes();
    await runMw(mw, req, res2);
    expect(res2.statusCode).toBe(429);
    expect((res2.body as { error: { code: string } }).error.code).toBe("RATE_LIMITED");
    expect(res2.headers["Retry-After"]).toBeDefined();
  });
});
