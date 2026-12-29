import { readFileSync } from "node:fs";
import pg from "pg";

// Below the timeout of the Fly.io health check (fly.toml).
const TIMEOUT_MS = 3000;

interface DatabaseOptions {
  url: string;
  // CA certificate of the database server. When set, TLS is required and verified.
  caFile?: string;
}

export function poolConfig({ url, caFile }: DatabaseOptions): pg.PoolConfig {
  const connectionString = new URL(url);
  let ssl: pg.PoolConfig["ssl"];
  if (caFile) {
    // pg lets "sslmode" in the URL replace the ssl options below.
    connectionString.searchParams.delete("sslmode");
    ssl = { ca: readFileSync(caFile, "utf8"), rejectUnauthorized: true };
  }

  return {
    connectionString: connectionString.toString(),
    ssl,
    // The Supabase session pooler allows few connections on the free plan.
    max: 5,
    connectionTimeoutMillis: TIMEOUT_MS,
    query_timeout: TIMEOUT_MS,
  };
}

export function createDatabase(options: DatabaseOptions) {
  const pool = new pg.Pool(poolConfig(options));
  return {
    pool,
    async check(): Promise<void> {
      await pool.query("select 1");
    },
  };
}
