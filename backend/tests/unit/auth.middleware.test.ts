import jwt from "jsonwebtoken";
import { env } from "@/config/env";
import { authenticate, optionalAuth, requireRole } from "@/middleware/auth";
import { UnauthorizedError, ForbiddenError } from "@/common/errors";

type Req = {
  header: (name: string) => string | undefined;
  cookies?: Record<string, string>;
  user?: { id: string; role: string; email: string };
};

function makeReq(headers: Record<string, string> = {}, cookies: Record<string, string> = {}): Req {
  return {
    header: (name: string): string | undefined => headers[name.toLowerCase()],
    cookies,
  };
}

function signTok(role = "customer") {
  return jwt.sign(
    { sub: "u-1", email: "u@x.io", role },
    env.JWT_ACCESS_SECRET,
    { expiresIn: "15m" },
  );
}

function runMw(
  mw: (req: import("express").Request, res: import("express").Response, next: (err?: unknown) => void) => unknown,
  req: Req,
) {
  return new Promise<unknown>((resolve) => {
    mw(
      req as import("express").Request,
      {} as import("express").Response,
      (err?: unknown) => resolve(err),
    );
  });
}

describe("auth middleware", () => {
  describe("authenticate()", () => {
    it("attaches req.user when Bearer token is valid", async () => {
      const req = makeReq({ authorization: `Bearer ${signTok()}` });
      const err = await runMw(authenticate, req);
      expect(err).toBeUndefined();
      expect(req.user).toMatchObject({ id: "u-1", role: "customer" });
    });

    it("falls back to access_token cookie", async () => {
      const req = makeReq({}, { access_token: signTok() });
      const err = await runMw(authenticate, req);
      expect(err).toBeUndefined();
      expect(req.user?.id).toBe("u-1");
    });

    it("rejects a request without any token", async () => {
      const err = await runMw(authenticate, makeReq());
      expect(err).toBeInstanceOf(UnauthorizedError);
    });

    it("rejects a tampered token", async () => {
      const err = await runMw(authenticate, makeReq({ authorization: "Bearer bogus.jwt.value" }));
      expect(err).toBeInstanceOf(UnauthorizedError);
    });
  });

  describe("optionalAuth()", () => {
    it("does not error when no token is present", async () => {
      const err = await runMw(optionalAuth, makeReq());
      expect(err).toBeUndefined();
    });

    it("silently ignores an invalid token", async () => {
      const req = makeReq({ authorization: "Bearer nope" });
      const err = await runMw(optionalAuth, req);
      expect(err).toBeUndefined();
      expect(req.user).toBeUndefined();
    });
  });

  describe("requireRole()", () => {
    it("calls next() when role matches", async () => {
      const mw = requireRole("admin");
      const req = { user: { id: "u", email: "e", role: "admin" } } as never as import("express").Request;
      const err = await new Promise<unknown>((resolve) =>
        mw(req, {} as import("express").Response, (e?: unknown) => resolve(e)),
      );
      expect(err).toBeUndefined();
    });

    it("rejects with ForbiddenError for mismatched role", async () => {
      const mw = requireRole("admin");
      const req = { user: { id: "u", email: "e", role: "customer" } } as never as import("express").Request;
      const err = await new Promise<unknown>((resolve) =>
        mw(req, {} as import("express").Response, (e?: unknown) => resolve(e)),
      );
      expect(err).toBeInstanceOf(ForbiddenError);
    });

    it("rejects with UnauthorizedError when no user is attached", async () => {
      const mw = requireRole("admin");
      const err = await new Promise<unknown>((resolve) =>
        mw({} as import("express").Request, {} as import("express").Response, (e?: unknown) => resolve(e)),
      );
      expect(err).toBeInstanceOf(UnauthorizedError);
    });
  });
});
