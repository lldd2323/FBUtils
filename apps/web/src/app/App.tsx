import { healthResponseSchema, type HealthResponse } from "@fbutils/shared";
import { useEffect, useState } from "react";

// Placeholder screen for the deployed skeleton. It has no translatable text on
// purpose: translations arrive with GEN-02.
export function App() {
  const [status, setStatus] = useState<HealthResponse["status"] | null>(null);

  useEffect(() => {
    fetch(new URL("/health", window.location.origin))
      .then((response) => response.json())
      .then((body) => setStatus(healthResponseSchema.parse(body).status))
      .catch(() => setStatus("unavailable"));
  }, []);

  return (
    <main>
      <h1>FBUtils</h1>
      <p role="status">API: {status ?? "…"}</p>
    </main>
  );
}
