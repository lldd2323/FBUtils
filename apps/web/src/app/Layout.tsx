import type { ReactNode } from "react";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { Logo } from "../components/Logo";

// Shared by every page, so the language can be changed from any of them.
export function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b-3 border-stitch bg-navy text-surface">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <Logo />
          <LanguageSwitcher />
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </>
  );
}
