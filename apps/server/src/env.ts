import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  HOST: z.string().default("0.0.0.0"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  // Folder with the compiled frontend. Unset in development: Vite serves it.
  WEB_DIST: z.string().min(1).optional(),
  // PostgreSQL connection string. A secret: never commit it.
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }).optional(),
  // CA certificate used to verify the database server.
  DATABASE_CA_FILE: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  return envSchema.parse(source);
}
