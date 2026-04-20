import jwt, { JwtPayload } from "jsonwebtoken";
import crypto from "crypto";
import { env } from "@/config/env";
import { redis } from "@/infrastructure/redis/redis";
import type { Role } from "@/common/types";
import { UnauthorizedError } from "@/common/errors";
import { RedisKey, RedisPrefix } from "@/constants";

type AccessPayload = { sub: string; email: string; role: Role };
type RefreshPayload = { sub: string; jti: string };

function hash(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function signAccessToken(user: { id: string; email: string; role: Role }): string {
  const payload: AccessPayload = { sub: user.id, email: user.email, role: user.role };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_TTL });
}

export async function signRefreshToken(userId: string): Promise<string> {
  const jti = crypto.randomUUID();
  const payload: RefreshPayload = { sub: userId, jti };
  const token = jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_TTL });
  await redis.set(RedisKey.authRefresh(jti), userId, "EX", env.JWT_REFRESH_TTL);
  return token;
}

export async function rotateRefreshToken(oldToken: string): Promise<{
  userId: string;
  newRefreshToken: string;
}> {
  let decoded: RefreshPayload & JwtPayload;
  try {
    decoded = jwt.verify(oldToken, env.JWT_REFRESH_SECRET) as RefreshPayload & JwtPayload;
  } catch {
    throw new UnauthorizedError("Invalid refresh token");
  }

  const stored = await redis.get(RedisKey.authRefresh(decoded.jti));
  if (!stored || stored !== decoded.sub) {
    throw new UnauthorizedError("Refresh token revoked or expired");
  }

  await redis.del(RedisKey.authRefresh(decoded.jti));
  const newRefreshToken = await signRefreshToken(decoded.sub);
  return { userId: decoded.sub, newRefreshToken };
}

export async function revokeAccessToken(token: string, expSeconds: number): Promise<void> {
  await redis.set(RedisKey.authBlacklist(hash(token)), "1", "EX", Math.max(1, expSeconds));
}

export async function isAccessTokenBlacklisted(token: string): Promise<boolean> {
  return (await redis.exists(RedisKey.authBlacklist(hash(token)))) === 1;
}

export async function revokeAllRefreshTokens(userId: string): Promise<void> {
  const stream = redis.scanStream({ match: `${RedisPrefix.AuthRefreshToken}*`, count: 200 });
  for await (const keys of stream) {
    if (!keys || !keys.length) continue;
    const vals = (await redis.mget(...(keys as string[]))) as (string | null)[];
    const toDel = (keys as string[]).filter((_, i) => vals[i] === userId);
    if (toDel.length) await redis.del(...toDel);
  }
}
