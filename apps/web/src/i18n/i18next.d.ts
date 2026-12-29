import type en from "./en.json";

// Makes a misspelled or missing translation key fail the type check.
declare module "i18next" {
  interface CustomTypeOptions {
    resources: { translation: typeof en };
  }
}
