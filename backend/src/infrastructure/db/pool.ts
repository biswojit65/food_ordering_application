import { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";
import { env } from "@/config/env";
import { logger } from "@/infrastructure/logger/logger";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on("error", (err) => logger.error("postgres pool error", { err: err.message }));

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  const start = Date.now();
  const res = await pool.query<T>(text, params as never[]);
  const ms = Date.now() - start;
  if (ms > 250) logger.warn("slow query", { ms, text });
  return res;
}

/**
 * Execute a function inside a transaction. Rolls back on any throw.
 * Used for order placement, payment settlement, etc. where atomicity matters.
 */
export async function withTx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function closePool(): Promise<void> {
  await pool.end();
}
