"use client";

import type { ReactNode } from "react";
import { getUiText } from "./extraCopy";
import { useLanguage } from "./LanguageContext";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { useReveal } from "./useReveal";

export function SiteShell({
  variant = "default",
  children,
}: {
  variant?: "default" | "paid" | "share" | "lost";
  children: ReactNode;
}) {
  const { lang } = useLanguage();
  useReveal();
  return (
    <div className={`shell shell--${variant}`}>
      <a href="#main" className="skip-link">
        {getUiText("nav.skip", lang)}
      </a>
      <SiteHeader />
      <main id="main" className="main">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
