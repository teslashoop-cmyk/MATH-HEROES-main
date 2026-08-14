import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query("CREATE TABLE IF NOT EXISTS schema_migrations (filename TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
  const files = ["001_initial_schema.sql", "002_seed_core.sql", "003_local_multiplayer.sql"];
  for (const filename of files) {
    const exists = await client.query("SELECT 1 FROM schema_migrations WHERE filename = $1", [filename]);
    if (exists.rowCount) continue;
    await client.query("BEGIN");
    await client.query(await readFile(path.join(process.cwd(), "db/migrations", filename), "utf8"));
    await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [filename]);
    await client.query("COMMIT");
    console.log(`Applied ${filename}`);
  }
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
