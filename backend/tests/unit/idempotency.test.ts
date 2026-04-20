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

import { idempotency } from "@/middleware/idempotency";
import { redis } from "@/infrastructure/redis/redis";

type MockRes = {
  statusCode: number;
  headers: Record<string, unknown>;
  status: jest.Mock;
  json: jest.Mock;
  body?: unknown;
  _onResponse?: () => void;
};

function buildReq(key: string | undefined, body: unknown = { foo: 1 }) {
  return {
    method: "POST",
    originalUrl: "/api/orders",
    header: (name: string) => (name.toLowerCase() === "idempotency-key" ? key : undefined),
    user: { id: "user-1" },
    body,
  } as never as import("express").Request;
}

function buildRes(): MockRes {
  const res = {
    statusCode: 200,
    headers: {} as Record<string, unknown>,
  } as MockRes;
  res.status = jest.fn(function (this: MockRes, code: number) {
    this.statusCode = code;
    return this;
  }) as unknown as jest.Mock;
  res.json = jest.fn(function (this: MockRes, b: unknown) {
    this.body = b;
    this._onResponse?.();
    return this;
  }) as unknown as jest.Mock;
  return res;
}

/**
 * Resolves when the middleware either (a) calls next, or (b) short-circuits by
 * sending a response directly. Either outcome counts as "middleware done".
 */
async function runMiddleware(req: import("express").Request, res: MockRes) {
  return new Promise<unknown>((resolve) => {
    let settled = false;
    const done = (err?: unknown) => {
      if (settled) return;
      settled = true;
      resolve(err);
    };
    res._onResponse = () => done(undefined);
    idempotency(req, res as unknown as import("express").Response, (err?: unknown) => done(err));
  });
}

describe("idempotency middleware", () => {
  afterEach(async () => {
    await redis.flushall();
  });

  it("is a no-op when no Idempotency-Key is present", async () => {
    const req = buildReq(undefined);
    const res = buildRes();
    const err = await runMiddleware(req, res);
    expect(err).toBeUndefined();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("rejects malformed keys with 400", async () => {
    const req = buildReq("short");
    const res = buildRes();
    await runMiddleware(req, res);
    expect(res.statusCode).toBe(400);
    expect((res.body as { error: { code: string } }).error.code).toBe("BAD_REQUEST");
  });

  it("caches the first response and replays it on retry", async () => {
    const key = "idem-key-abcdefgh";

    const req1 = buildReq(key);
    const res1 = buildRes();
    const err1 = await runMiddleware(req1, res1);
    expect(err1).toBeUndefined();
    res1.statusCode = 201;
    res1.json({ ok: true, data: { id: "order-1" } });

    // Let the post-write cache set settle.
    await new Promise((r) => setTimeout(r, 40));

    const req2 = buildReq(key);
    const res2 = buildRes();
    await runMiddleware(req2, res2);
    expect(res2.statusCode).toBe(201);
    expect(res2.body).toEqual({ ok: true, data: { id: "order-1" } });
  });

  it("409s when the same key is reused with a different body", async () => {
    const key = "idem-key-zxcvbnma";

    const req1 = buildReq(key, { cart: [1] });
    const res1 = buildRes();
    await runMiddleware(req1, res1);
    res1.json({ ok: true });
    await new Promise((r) => setTimeout(r, 40));

    const req2 = buildReq(key, { cart: [1, 2] });
    const res2 = buildRes();
    const err = await runMiddleware(req2, res2);
    expect(err).toBeDefined();
    expect((err as { status: number }).status).toBe(409);
  });
});
