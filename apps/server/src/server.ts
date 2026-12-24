import { buildApp } from "./app";
import { loadEnv } from "./env";

const env = loadEnv();
const app = await buildApp({ logger: { level: env.LOG_LEVEL }, webDist: env.WEB_DIST });

// Fly.io stops the machine on every deploy: finish in-flight requests first.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => void app.close());
}

await app.listen({ port: env.PORT, host: env.HOST });
