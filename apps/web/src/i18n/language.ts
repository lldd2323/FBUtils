import { languageSchema, type Language } from "@fbutils/shared";

export const STORAGE_KEY = "fbutils.language";
const DEFAULT_LANGUAGE: Language = "en";

// The saved choice wins; otherwise the first browser language the app supports.
export function detectLanguage(
  saved: string | null,
  browserLanguages: readonly string[],
): Language {
  for (const candidate of [saved, ...browserLanguages]) {
    const parsed = languageSchema.safeParse(candidate?.split("-")[0]?.toLowerCase());
    if (parsed.success) return parsed.data;
  }
  return DEFAULT_LANGUAGE;
}

// Storage throws when the browser blocks it; the app then works without memory.
export function readSavedLanguage(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveLanguage(language: Language): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // The choice lasts until the page is closed.
  }
}
