import fs from "fs/promises";
import path from "path";
import { pool } from "./pool";
import { logger } from "@/infrastructure/logger/logger";

/**
 * Minimal SQL migrator. Reads .sql files from ./migrations sorted ASCENDING,
 * skips any already recorded in _migrations. No runtime migration library —
 * keeps the blast radius small and avoids abandonware.
 */

async function run() {
  const dir = path.join(__dirname, "migrations");
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".sql")).sort();

  // Bootstrap table before querying.
  await pool.query(`CREATE TABLE IF NOT EXISTS _migrations (
    id VARCHAR(80) PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);

  const applied = new Set<string>(
    (await pool.query<{ id: string }>("SELECT id FROM _migrations")).rows.map((r) => r.id),
  );

  for (const f of files) {
    if (applied.has(f)) {
      logger.info(`↷ skip ${f} (already applied)`);
      continue;
    }
    const sql = await fs.readFile(path.join(dir, f), "utf8");
    logger.info(`▸ applying ${f}`);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("INSERT INTO _migrations (id) VALUES ($1)", [f]);
      await client.query("COMMIT");
      logger.info(`✓ applied ${f}`);
    } catch (err) {
      await client.query("ROLLBACK");
      logger.error(`✗ failed ${f}`, { err: (err as Error).message });
      throw err;
    } finally {
      client.release();
    }
  }
  await pool.end();
  logger.info("migrations done");
}

run().catch((e) => {
  logger.error("migration failed", { err: (e as Error).message });
  process.exit(1);
});
