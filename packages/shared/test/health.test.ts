import { describe, expect, it } from "vitest";
import { healthResponseSchema } from "../src";

describe("healthResponseSchema", () => {
  it("accepts a known status", () => {
    expect(healthResponseSchema.parse({ status: "ok" })).toEqual({ status: "ok" });
  });

  it("rejects an unknown status", () => {
    expect(healthResponseSchema.safeParse({ status: "maybe" }).success).toBe(false);
  });
});
