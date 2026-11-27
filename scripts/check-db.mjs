// Checks that DATABASE_URL in .env points at a reachable Postgres (Neon) database.
import { existsSync } from "node:fs";
import pg from "pg";

if (existsSync(".env")) process.loadEnvFile(".env");
const url = process.env.DATABASE_URL || "";

if (!/^postgres(ql)?:\/\//.test(url) || url.includes("USER:PASSWORD")) {
  console.error("\nDATABASE_URL is not set yet.\nOpen .env and paste your Neon connection string after DATABASE_URL=\n");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 20000 });
try {
  await client.connect();
  const { rows } = await client.query("select current_database() as db, split_part(version(), ' ', 2) as version");
  console.log(`Connected to database "${rows[0].db}" (PostgreSQL ${rows[0].version}).`);
} catch (err) {
  console.error(`\nCould not connect to the database: ${err.message}\nCheck DATABASE_URL in .env (copy it again from the Neon dashboard) and your internet connection.\n`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}

