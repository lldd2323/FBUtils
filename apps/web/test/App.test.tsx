import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { App } from "../src/app/App";
import i18n from "../src/i18n";
import { STORAGE_KEY } from "../src/i18n/language";

const server = setupServer();
let healthRequests = 0;

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(async () => {
  healthRequests = 0;
  window.localStorage.clear();
  await i18n.changeLanguage("en");
  server.use(
    http.get("*/health", () => {
      healthRequests += 1;
      return HttpResponse.json({ status: "ok" });
    }),
  );
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

describe("App", () => {
  it("shows the API status", async () => {
    render(<App />);

    expect(await screen.findByText("Service status: available")).toBeTruthy();
  });

  it("shows the API as unavailable when the request fails", async () => {
    server.use(http.get("*/health", () => HttpResponse.error()));
    render(<App />);

    expect(await screen.findByText("Service status: unavailable")).toBeTruthy();
  });

  it("changes every text without loading the data again", async () => {
    render(<App />);
    await screen.findByText("Service status: available");

    fireEvent.click(screen.getByRole("button", { name: "Español" }));

    expect(screen.getByRole("heading").textContent).toBe("Prepara tu draft de fantasy baseball");
    expect(screen.getByText("Las herramientas están en construcción.")).toBeTruthy();
    expect(screen.getByText("Estado del servicio: disponible")).toBeTruthy();
    expect(screen.getByRole("group", { name: "Idioma" })).toBeTruthy();
    expect(document.documentElement.lang).toBe("es");
    expect(document.title).toBe("FBUtils · Herramientas de draft");
    expect(healthRequests).toBe(1);
  });

  it("marks the active language and saves the choice", () => {
    render(<App />);
    const spanish = screen.getByRole("button", { name: "Español" });
    expect(spanish.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(spanish);

    expect(spanish.getAttribute("aria-pressed")).toBe("true");
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("es");
  });
});
