import { buildApp } from "./app";
import { createDatabase } from "./db/connection";
import { loadEnv } from "./env";

const env = loadEnv();
const database = env.DATABASE_URL
  ? createDatabase({ url: env.DATABASE_URL, caFile: env.DATABASE_CA_FILE })
  : undefined;
const app = await buildApp({
  logger: { level: env.LOG_LEVEL },
  webDist: env.WEB_DIST,
  checkDatabase: database?.check,
});

if (database) {
  // Without a listener, a dropped idle connection would stop the process.
  database.pool.on("error", (error) => app.log.error(error, "idle database connection failed"));
  app.addHook("onClose", () => database.pool.end());
}

// Fly.io stops the machine on every deploy: finish in-flight requests first.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => void app.close());
}

await app.listen({ port: env.PORT, host: env.HOST });
