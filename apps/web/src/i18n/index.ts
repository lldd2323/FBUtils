import type { Language } from "@fbutils/shared";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en.json";
import es from "./es.json";
import { detectLanguage, readSavedLanguage, saveLanguage } from "./language";

function updateDocument() {
  document.documentElement.lang = i18n.language;
  document.title = i18n.t("app.title");
}

i18n.on("languageChanged", updateDocument);

void i18n.use(initReactI18next).init({
  resources: { es: { translation: es }, en: { translation: en } },
  lng: detectLanguage(readSavedLanguage(), navigator.languages),
  fallbackLng: "en",
  // The texts are bundled, so the first render already has them.
  initAsync: false,
  // React already escapes what it renders.
  interpolation: { escapeValue: false },
});

export function setLanguage(language: Language) {
  saveLanguage(language);
  void i18n.changeLanguage(language);
}

export default i18n;
