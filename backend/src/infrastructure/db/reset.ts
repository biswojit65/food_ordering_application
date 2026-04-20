import { pool } from "./pool";
import { logger } from "@/infrastructure/logger/logger";
import { spawnSync } from "child_process";

async function reset() {
  logger.warn("⚠ dropping public schema — dev only");
  await pool.query(`
    DROP SCHEMA IF EXISTS public CASCADE;
    CREATE SCHEMA public;
    GRANT ALL ON SCHEMA public TO PUBLIC;
  `);
  await pool.end();

  const run = (cmd: string) => {
    const r = spawnSync("npx", ["tsx", cmd], { stdio: "inherit" });
    if (r.status !== 0) process.exit(r.status ?? 1);
  };
  run("src/infrastructure/db/migrate.ts");
  run("src/infrastructure/db/seed.ts");
}

reset().catch((e) => {
  logger.error("reset failed", { err: (e as Error).message });
  process.exit(1);
});
