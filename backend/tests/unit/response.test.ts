import { ok, fail } from "@/common/response";

interface MockRes {
  statusCode: number;
  locals: Record<string, unknown>;
  body?: unknown;
  status: jest.Mock;
  json: jest.Mock;
}

function buildRes(): MockRes {
  const res: MockRes = {
    statusCode: 200,
    locals: {},
    status: jest.fn(),
    json: jest.fn(),
  };
  res.status = jest.fn(function (this: MockRes, code: number) {
    this.statusCode = code;
    return this;
  }) as unknown as jest.Mock;
  res.json = jest.fn(function (this: MockRes, body: unknown) {
    this.body = body;
    return this;
  }) as unknown as jest.Mock;
  return res;
}

describe("response envelope", () => {
  it("ok() wraps data with ok:true, status defaults to 200", () => {
    const res = buildRes();
    res.locals.correlationId = "cid-1";
    ok(res as unknown as import("express").Response, { hello: "world" });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.body).toEqual({
      ok: true,
      data: { hello: "world" },
      meta: undefined,
      requestId: "cid-1",
    });
  });

  it("ok() propagates custom status and meta", () => {
    const res = buildRes();
    ok(res as unknown as import("express").Response, { id: 1 }, 201, { total: 100 });
    expect(res.status).toHaveBeenCalledWith(201);
    expect((res.body as { meta: unknown }).meta).toEqual({ total: 100 });
  });

  it("fail() wraps the error shape", () => {
    const res = buildRes();
    res.locals.correlationId = "cid-2";
    fail(res as unknown as import("express").Response, 400, "BAD_REQUEST", "boom", {
      field: "email",
    });
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.body).toEqual({
      ok: false,
      error: { code: "BAD_REQUEST", message: "boom", details: { field: "email" } },
      requestId: "cid-2",
    });
  });
});
