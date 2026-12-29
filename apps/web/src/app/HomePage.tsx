import { healthResponseSchema, type HealthResponse } from "@fbutils/shared";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export function HomePage() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<HealthResponse["status"] | null>(null);

  useEffect(() => {
    fetch(new URL("/health", window.location.origin))
      .then((response) => response.json())
      .then((body) => setStatus(healthResponseSchema.parse(body).status))
      .catch(() => setStatus("unavailable"));
  }, []);

  return (
    <>
      <h1 className="font-display text-3xl font-bold text-navy">{t("home.title")}</h1>
      <p className="mt-2 text-base">{t("home.intro")}</p>
      <p role="status" className="mt-6 text-sm text-ink-muted">
        {t(`apiStatus.${status ?? "checking"}`)}
      </p>
    </>
  );
}
