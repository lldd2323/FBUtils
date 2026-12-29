import { languageSchema } from "@fbutils/shared";
import { useTranslation } from "react-i18next";
import { setLanguage } from "../i18n";

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();

  return (
    <div role="group" aria-label={t("language.label")} className="flex gap-1">
      {languageSchema.options.map((language) => (
        <button
          key={language}
          type="button"
          lang={language}
          aria-label={t(`language.${language}.name`)}
          aria-pressed={i18n.language === language}
          onClick={() => setLanguage(language)}
          className="h-7 min-w-10 cursor-pointer rounded-md px-2 text-xs font-semibold text-surface/80 hover:text-surface aria-pressed:bg-surface aria-pressed:text-navy pointer-coarse:h-10"
        >
          {t(`language.${language}.short`)}
        </button>
      ))}
    </div>
  );
}
