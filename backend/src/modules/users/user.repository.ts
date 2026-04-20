import { query, withTx } from "@/infrastructure/db/pool";
import type { PoolClient } from "pg";
import type { Role } from "@/common/types";

export interface UserRow {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
  password_hash: string | null;
  oauth_provider: string | null;
  oauth_provider_id: string | null;
  totp_secret: string | null;
  totp_enabled: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export async function findById(id: string): Promise<UserRow | null> {
  const r = await query<UserRow>("SELECT * FROM users WHERE id = $1 LIMIT 1", [id]);
  return r.rows[0] ?? null;
}

export async function findByEmail(email: string): Promise<UserRow | null> {
  const r = await query<UserRow>("SELECT * FROM users WHERE email = $1 LIMIT 1", [email]);
  return r.rows[0] ?? null;
}

export async function findByOAuth(
  provider: string,
  providerId: string,
): Promise<UserRow | null> {
  const r = await query<UserRow>(
    "SELECT * FROM users WHERE oauth_provider = $1 AND oauth_provider_id = $2 LIMIT 1",
    [provider, providerId],
  );
  return r.rows[0] ?? null;
}

export async function createUser(
  input: {
    email: string;
    name: string;
    phone?: string;
    passwordHash: string | null;
    role: Role;
    oauthProvider?: string;
    oauthProviderId?: string;
  },
  client?: PoolClient,
): Promise<UserRow> {
  const q = `
    INSERT INTO users (email, name, phone, password_hash, role, oauth_provider, oauth_provider_id)
    VALUES ($1,$2,$3,$4,$5,$6,$7)
    RETURNING *`;
  const params = [
    input.email,
    input.name,
    input.phone ?? null,
    input.passwordHash,
    input.role,
    input.oauthProvider ?? null,
    input.oauthProviderId ?? null,
  ];
  const r = client
    ? await client.query<UserRow>(q, params)
    : await query<UserRow>(q, params);
  return r.rows[0];
}

export async function setTotpSecret(userId: string, secret: string | null): Promise<void> {
  await query("UPDATE users SET totp_secret = $1, updated_at = now() WHERE id = $2", [
    secret,
    userId,
  ]);
}

export async function setTotpEnabled(userId: string, enabled: boolean): Promise<void> {
  await query("UPDATE users SET totp_enabled = $1, updated_at = now() WHERE id = $2", [
    enabled,
    userId,
  ]);
}

export async function updateProfile(
  userId: string,
  patch: { name?: string; phone?: string },
): Promise<UserRow | null> {
  return withTx(async (c) => {
    const r = await c.query<UserRow>(
      `UPDATE users
         SET name = COALESCE($2, name),
             phone = COALESCE($3, phone),
             updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [userId, patch.name ?? null, patch.phone ?? null],
    );
    return r.rows[0] ?? null;
  });
}
