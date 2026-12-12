"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getUiText } from "./extraCopy";
import { MenuIcon } from "./Icons";
import { useLanguage } from "./LanguageContext";
import { ScribbleLink } from "./ScribbleLink";

const NAV = [
  { href: "/check", key: "home.primary" },
  { href: "/paid", key: "nav.paid" },
  { href: "/decrypt", key: "nav.decrypt" },
  { href: "/privacy", key: "nav.privacy" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const { lang, toggleLang } = useLanguage();
  // Phones fold the links behind a menu button; a new page closes it.
  const [open, setOpen] = useState(false);
  const [openedOn, setOpenedOn] = useState(pathname);
  if (openedOn !== pathname) {
    setOpenedOn(pathname);
    setOpen(false);
  }
  // Escape closes the open menu and puts focus back on its button.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      document.getElementById("menu-toggle")?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="site-header">
      <div className="frame site-header__inner">
        <Link
          href="/"
          className="brand"
          aria-label={getUiText("nav.home", lang)}
        >
          <Image src="/logo.svg" alt="" width={34} height={41} priority />
          <span className="wordmark">Phrouros</span>
        </Link>
        <button
          type="button"
          id="menu-toggle"
          className="btn btn--quiet menu-toggle"
          aria-label={getUiText("nav.main", lang)}
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen(!open)}
        >
          <MenuIcon open={open} />
        </button>
        <nav
          id="site-nav"
          className="site-nav"
          data-open={open || undefined}
          aria-label={getUiText("nav.main", lang)}
        >
          {NAV.map((item) => (
            <ScribbleLink
              key={item.href}
              href={item.href}
              className="site-nav__link"
              current={pathname === item.href}
            >
              {getUiText(item.key, lang)}
            </ScribbleLink>
          ))}
        </nav>
        <button
          type="button"
          className="btn btn--quiet lang-toggle"
          onClick={toggleLang}
          aria-label={lang === "or" ? "Switch to English" : "ଓଡ଼ିଆକୁ ବଦଳାନ୍ତୁ"}
          lang={lang === "or" ? "en" : "or"}
        >
          {lang === "or" ? "English" : "ଓଡ଼ିଆ"}
        </button>
      </div>
    </header>
  );
}
