import bcrypt from "bcrypt";
import { authenticator } from "otplib";
import qrcode from "qrcode";
import { env } from "@/config/env";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from "@/common/errors";
import * as users from "@/modules/users/user.repository";
import {
  rotateRefreshToken,
  signAccessToken,
  signRefreshToken,
  revokeAllRefreshTokens,
} from "./token.service";
import type { RegisterInput, LoginInput } from "./auth.dto";

authenticator.options = { window: 1, step: 30 };

type TokenBundle = { accessToken: string; refreshToken: string };

function pub(u: users.UserRow) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    phone: u.phone,
    role: u.role,
    totpEnabled: u.totp_enabled,
    createdAt: u.created_at,
  };
}

export async function register(input: RegisterInput): Promise<{
  user: ReturnType<typeof pub>;
  tokens: TokenBundle;
}> {
  const existing = await users.findByEmail(input.email);
  if (existing) throw new ConflictError("Email already registered");

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);
  const user = await users.createUser({
    email: input.email,
    name: input.name,
    phone: input.phone,
    passwordHash,
    role: input.role,
  });

  const tokens = await issueTokens(user);
  return { user: pub(user), tokens };
}

export async function login(
  input: LoginInput,
): Promise<
  | { mfaRequired: true; userId: string }
  | { mfaRequired: false; user: ReturnType<typeof pub>; tokens: TokenBundle }
> {
  const user = await users.findByEmail(input.email);
  if (!user || !user.password_hash) throw new UnauthorizedError("Invalid credentials");
  if (!user.is_active) throw new UnauthorizedError("Account disabled");

  const ok = await bcrypt.compare(input.password, user.password_hash);
  if (!ok) throw new UnauthorizedError("Invalid credentials");

  if (user.totp_enabled) {
    if (!input.totp) return { mfaRequired: true, userId: user.id };
    const valid = authenticator.check(input.totp, user.totp_secret ?? "");
    if (!valid) throw new UnauthorizedError("Invalid 2FA code");
  }

  const tokens = await issueTokens(user);
  return { mfaRequired: false, user: pub(user), tokens };
}

export async function refresh(refreshToken: string): Promise<TokenBundle> {
  const { userId, newRefreshToken } = await rotateRefreshToken(refreshToken);
  const user = await users.findById(userId);
  if (!user) throw new UnauthorizedError();
  const accessToken = signAccessToken(user);
  return { accessToken, refreshToken: newRefreshToken };
}

export async function logoutAllSessions(userId: string): Promise<void> {
  await revokeAllRefreshTokens(userId);
}

/* ------------------------------- 2FA (TOTP) ------------------------------- */

export async function beginTotpEnrollment(
  userId: string,
): Promise<{ otpauthUrl: string; qrDataUrl: string; secret: string }> {
  const user = await users.findById(userId);
  if (!user) throw new NotFoundError();
  const secret = authenticator.generateSecret();
  await users.setTotpSecret(userId, secret);
  const otpauthUrl = authenticator.keyuri(user.email, env.TOTP_ISSUER, secret);
  const qrDataUrl = await qrcode.toDataURL(otpauthUrl);
  return { otpauthUrl, qrDataUrl, secret };
}

export async function confirmTotpEnrollment(userId: string, token: string): Promise<void> {
  const user = await users.findById(userId);
  if (!user || !user.totp_secret) throw new BadRequestError("2FA not initialized");
  const valid = authenticator.check(token, user.totp_secret);
  if (!valid) throw new UnauthorizedError("Invalid 2FA code");
  await users.setTotpEnabled(userId, true);
}

export async function disableTotp(userId: string): Promise<void> {
  await users.setTotpEnabled(userId, false);
  await users.setTotpSecret(userId, null);
}

/* ------------------------------ OAuth (Google) ---------------------------- */

export async function upsertOAuthUser(profile: {
  provider: string;
  providerId: string;
  email: string;
  name: string;
}): Promise<users.UserRow> {
  const existing = await users.findByOAuth(profile.provider, profile.providerId);
  if (existing) return existing;
  const byEmail = await users.findByEmail(profile.email.toLowerCase());
  if (byEmail) return byEmail;
  return users.createUser({
    email: profile.email.toLowerCase(),
    name: profile.name,
    passwordHash: null,
    role: "customer",
    oauthProvider: profile.provider,
    oauthProviderId: profile.providerId,
  });
}

/* ---------------------------------- helpers ------------------------------- */

async function issueTokens(user: users.UserRow): Promise<TokenBundle> {
  const accessToken = signAccessToken(user);
  const refreshToken = await signRefreshToken(user.id);
  return { accessToken, refreshToken };
}
