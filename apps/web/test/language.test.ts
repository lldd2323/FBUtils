import { afterEach, describe, expect, it, vi } from "vitest";
import en from "../src/i18n/en.json";
import es from "../src/i18n/es.json";
import { detectLanguage, readSavedLanguage, saveLanguage, STORAGE_KEY } from "../src/i18n/language";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("detectLanguage", () => {
  it.each([
    [["es-MX"], "es"],
    [["en-GB"], "en"],
    [["fr-FR"], "en"],
    [["fr-FR", "es-ES", "en-US"], "es"],
    [[], "en"],
  ])("picks the language for a browser set to %j", (browser, expected) => {
    expect(detectLanguage(null, browser)).toBe(expected);
  });

  it("prefers the saved choice over the browser", () => {
    expect(detectLanguage("es", ["en-US"])).toBe("es");
  });

  it("ignores a saved value that is not a supported language", () => {
    expect(detectLanguage("klingon", ["es-AR"])).toBe("es");
  });
});

describe("saved language", () => {
  it("applies when the app starts", async () => {
    window.localStorage.setItem(STORAGE_KEY, "es");
    vi.stubGlobal("navigator", { languages: ["en-US"] });
    vi.resetModules();

    const { default: i18n } = await import("../src/i18n");

    expect(i18n.language).toBe("es");
    expect(document.documentElement.lang).toBe("es");
  });

  it("is skipped when the browser blocks storage", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });

    expect(readSavedLanguage()).toBeNull();
    expect(() => saveLanguage("es")).not.toThrow();
  });
});

describe("translation files", () => {
  const entries = (node: object, prefix = ""): [string, string][] =>
    Object.entries(node).flatMap(([key, value]) =>
      typeof value === "string"
        ? [[prefix + key, value]]
        : entries(value as object, `${prefix}${key}.`),
    );

  it("have the same keys and no empty text", () => {
    const keys = (file: object) =>
      entries(file)
        .map(([key]) => key)
        .sort();

    expect(keys(es)).toEqual(keys(en));
    for (const [, text] of [...entries(es), ...entries(en)]) {
      expect(text.trim()).not.toBe("");
    }
  });
});
