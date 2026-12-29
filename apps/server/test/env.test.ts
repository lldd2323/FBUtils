import { describe, expect, it } from "vitest";
import { loadEnv } from "../src/env";

describe("loadEnv", () => {
  it("applies defaults", () => {
    expect(loadEnv({})).toEqual({ PORT: 3000, HOST: "0.0.0.0", LOG_LEVEL: "info" });
  });

  it("rejects a database URL that is not PostgreSQL", () => {
    expect(() => loadEnv({ DATABASE_URL: "https://example.com" })).toThrow();
  });

  it("rejects an invalid port", () => {
    expect(() => loadEnv({ PORT: "abc" })).toThrow();
  });
});
