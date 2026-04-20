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

import jwt from "jsonwebtoken";
import { env } from "@/config/env";
import {
  signAccessToken,
  signRefreshToken,
  rotateRefreshToken,
  revokeAccessToken,
  isAccessTokenBlacklisted,
  revokeAllRefreshTokens,
} from "@/modules/auth/token.service";
import { redis } from "@/infrastructure/redis/redis";

const USER = { id: "user-1", email: "u@x.io", role: "customer" as const };

describe("token.service", () => {
  afterEach(async () => {
    await redis.flushall();
  });

  it("signAccessToken produces a verifiable JWT carrying identity", () => {
    const t = signAccessToken(USER);
    const payload = jwt.verify(t, env.JWT_ACCESS_SECRET) as {
      sub: string;
      email: string;
      role: string;
    };
    expect(payload.sub).toBe(USER.id);
    expect(payload.email).toBe(USER.email);
    expect(payload.role).toBe(USER.role);
  });

  it("signRefreshToken persists the jti in Redis against the user id", async () => {
    const t = await signRefreshToken(USER.id);
    const decoded = jwt.verify(t, env.JWT_REFRESH_SECRET) as { sub: string; jti: string };
    const stored = await redis.get(`auth:refresh:${decoded.jti}`);
    expect(stored).toBe(USER.id);
  });

  it("rotateRefreshToken invalidates the old jti and returns a fresh token", async () => {
    const old = await signRefreshToken(USER.id);
    const { newRefreshToken, userId } = await rotateRefreshToken(old);
    expect(userId).toBe(USER.id);
    expect(newRefreshToken).not.toBe(old);
    // Old refresh token rotated → re-rotating it must throw.
    await expect(rotateRefreshToken(old)).rejects.toThrow(/revoked|expired/i);
  });

  it("rotateRefreshToken rejects a tampered token", async () => {
    await expect(rotateRefreshToken("not.a.jwt")).rejects.toThrow(/invalid/i);
  });

  it("revokeAccessToken stores a blacklist entry", async () => {
    const t = signAccessToken(USER);
    await revokeAccessToken(t, 60);
    await expect(isAccessTokenBlacklisted(t)).resolves.toBe(true);
  });

  it("revokeAllRefreshTokens nukes every jti belonging to the user", async () => {
    const a = await signRefreshToken(USER.id);
    const b = await signRefreshToken(USER.id);
    await revokeAllRefreshTokens(USER.id);
    await expect(rotateRefreshToken(a)).rejects.toThrow();
    await expect(rotateRefreshToken(b)).rejects.toThrow();
  });
});
