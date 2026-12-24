import fastifyStatic from "@fastify/static";
import type { HealthResponse } from "@fbutils/shared";
import Fastify, { type FastifyServerOptions } from "fastify";

interface AppOptions {
  logger?: FastifyServerOptions["logger"];
  webDist?: string;
}

export async function buildApp({ logger = false, webDist }: AppOptions = {}) {
  const app = Fastify({ logger });

  // TODO: query the database once it is connected (docs/api.md, section 3.1).
  app.get("/health", async (): Promise<HealthResponse> => ({ status: "ok" }));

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
