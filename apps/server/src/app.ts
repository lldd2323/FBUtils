import fastifyStatic from "@fastify/static";
import type { HealthResponse } from "@fbutils/shared";
import Fastify, { type FastifyServerOptions } from "fastify";

interface AppOptions {
  logger?: FastifyServerOptions["logger"];
  webDist?: string;
  // Rejects when the database does not answer. Unset when there is no database.
  checkDatabase?: () => Promise<void>;
}

export async function buildApp({ logger = false, webDist, checkDatabase }: AppOptions = {}) {
  const app = Fastify({ logger });

  app.get("/health", async (request, reply): Promise<HealthResponse> => {
    try {
      if (!checkDatabase) throw new Error("DATABASE_URL is not set");
      await checkDatabase();
      return { status: "ok" };
    } catch (error) {
      request.log.error(error, "database check failed");
      reply.code(503);
      return { status: "unavailable" };
    }
  });

  if (webDist) {
    await app.register(fastifyStatic, { root: webDist });
  }

  // Unknown pages fall back to the SPA; unknown API routes stay as JSON errors.
  app.setNotFoundHandler((request, reply) => {
    const isPage =
      request.method === "GET" && !request.url.startsWith("/api/") && request.url !== "/api";
    if (webDist && isPage) {
      return reply.sendFile("index.html");
    }
    return reply.code(404).send({ error: { code: "NOT_FOUND" } });
  });

  return app;
}
