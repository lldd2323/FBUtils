import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app";
import { createDatabase } from "../src/db/connection";

// Needs a real PostgreSQL: CI provides one.
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("database", () => {
  it("reports health through a real connection", async () => {
    const database = createDatabase({ url: url! });
    const app = await buildApp({ checkDatabase: database.check });
    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    await database.pool.end();
  });
});
