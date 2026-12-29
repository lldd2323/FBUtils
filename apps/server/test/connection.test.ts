import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { poolConfig } from "../src/db/connection";

describe("poolConfig", () => {
  let folder: string;
  let caFile: string;

  beforeAll(() => {
    folder = mkdtempSync(join(tmpdir(), "fbutils-ca-"));
    caFile = join(folder, "ca.crt");
    writeFileSync(caFile, "certificate");
  });

  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  it("verifies the server when there is a CA, whatever the URL says", () => {
    const config = poolConfig({ url: "postgresql://u:p@db:5432/x?sslmode=disable", caFile });

    expect(config.ssl).toEqual({ ca: "certificate", rejectUnauthorized: true });
    expect(config.connectionString).not.toContain("sslmode");
  });

  it("does not use TLS without a CA (local and CI databases)", () => {
    expect(poolConfig({ url: "postgresql://u:p@localhost:5432/x" }).ssl).toBeUndefined();
  });
});
