import { correlationId } from "@/middleware/correlationId";

function makeReq(header?: string) {
  return {
    header: (name: string) =>
      name.toLowerCase() === "x-request-id" ? header : undefined,
  } as never as import("express").Request;
}

function makeRes() {
  const res = {
    locals: {} as Record<string, unknown>,
    setHeader: jest.fn(),
  };
  return res as unknown as import("express").Response;
}

describe("correlationId middleware", () => {
  it("reuses an incoming id when one is present", () => {
    const req = makeReq("ext-abc-123");
    const res = makeRes();
    correlationId(req, res, () => {});
    expect(req.correlationId).toBe("ext-abc-123");
    expect(res.locals.correlationId).toBe("ext-abc-123");
    expect((res.setHeader as jest.Mock)).toHaveBeenCalledWith("x-request-id", "ext-abc-123");
  });

  it("generates one when absent", () => {
    const req = makeReq(undefined);
    const res = makeRes();
    correlationId(req, res, () => {});
    expect(req.correlationId).toMatch(/^[A-Za-z0-9_-]+$/);
    expect((req.correlationId ?? "").length).toBeGreaterThanOrEqual(8);
  });

  it("rejects an absurdly long injected id and generates its own", () => {
    const req = makeReq("x".repeat(200));
    const res = makeRes();
    correlationId(req, res, () => {});
    expect(req.correlationId).not.toEqual("x".repeat(200));
  });
});
