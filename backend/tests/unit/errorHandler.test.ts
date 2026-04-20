import { ZodError } from "zod";
import { errorHandler, notFoundHandler } from "@/middleware/errorHandler";
import { BadRequestError, NotFoundError } from "@/common/errors";

function buildRes() {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    locals: {} as Record<string, unknown>,
  };
  const status = jest.fn(function (this: typeof res, code: number) {
    this.statusCode = code;
    return this;
  });
  const json = jest.fn(function (this: typeof res, body: unknown) {
    this.body = body;
    return this;
  });
  return Object.assign(res, { status, json }) as unknown as import("express").Response & {
    body?: unknown;
  };
}

describe("errorHandler", () => {
  it("notFoundHandler returns a 404 envelope", () => {
    const res = buildRes();
    notFoundHandler(
      {} as import("express").Request,
      res as unknown as import("express").Response,
    );
    expect(res.statusCode).toBe(404);
    expect((res.body as { error: { code: string } }).error.code).toBe("NOT_FOUND");
  });

  it("maps AppError to its embedded status/code", () => {
    const res = buildRes();
    errorHandler(
      new BadRequestError("bad", { foo: "bar" }),
      { correlationId: "cid" } as import("express").Request,
      res,
      jest.fn(),
    );
    expect(res.statusCode).toBe(400);
    expect((res.body as { error: { code: string; details: unknown } }).error).toEqual({
      code: "BAD_REQUEST",
      message: "bad",
      details: { foo: "bar" },
    });
  });

  it("maps ZodError to 400 with flattened details", () => {
    const zerr = new ZodError([
      { path: ["email"], message: "invalid", code: "custom" } as never,
    ]);
    const res = buildRes();
    errorHandler(zerr, {} as import("express").Request, res, jest.fn());
    expect(res.statusCode).toBe(400);
  });

  it("maps unknown errors to 500 INTERNAL_ERROR", () => {
    const res = buildRes();
    errorHandler(new Error("surprise"), {} as import("express").Request, res, jest.fn());
    expect(res.statusCode).toBe(500);
    expect((res.body as { error: { code: string } }).error.code).toBe("INTERNAL_ERROR");
  });

  it("still returns 404 for NotFoundError", () => {
    const res = buildRes();
    errorHandler(new NotFoundError(), {} as import("express").Request, res, jest.fn());
    expect(res.statusCode).toBe(404);
  });
});
