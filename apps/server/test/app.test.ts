import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { healthResponseSchema } from "@fbutils/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app";

describe("API", () => {
  it("reports health", async () => {
    const app = await buildApp();
    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(healthResponseSchema.parse(response.json())).toEqual({ status: "ok" });
  });

  it("answers unknown routes with an error code", async () => {
    const app = await buildApp();
    const response = await app.inject({ method: "GET", url: "/api/nothing" });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: { code: "NOT_FOUND" } });
  });
});

describe("static frontend", () => {
  let webDist: string;

  beforeAll(() => {
    webDist = mkdtempSync(join(tmpdir(), "fbutils-web-"));
    writeFileSync(join(webDist, "index.html"), "<title>spa</title>");
  });

  afterAll(() => rmSync(webDist, { recursive: true, force: true }));

  it.each(["/", "/rankings/123"])("serves the SPA on %s", async (url) => {
    const app = await buildApp({ webDist });
    const response = await app.inject({ method: "GET", url });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("<title>spa</title>");
    await app.close();
  });

  it.each([
    ["GET", "/api/nothing"],
    ["POST", "/rankings"],
  ] as const)("does not serve the SPA on %s %s", async (method, url) => {
    const app = await buildApp({ webDist });
    const response = await app.inject({ method, url });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: { code: "NOT_FOUND" } });
    await app.close();
  });
});
