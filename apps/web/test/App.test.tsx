import { cleanup, render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { App } from "../src/app/App";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

describe("App", () => {
  it("shows the API status", async () => {
    server.use(http.get("*/health", () => HttpResponse.json({ status: "ok" })));
    render(<App />);

    expect(await screen.findByText("API: ok")).toBeTruthy();
  });

  it("shows the API as unavailable when the request fails", async () => {
    server.use(http.get("*/health", () => HttpResponse.error()));
    render(<App />);

    expect(await screen.findByText("API: unavailable")).toBeTruthy();
  });
});
