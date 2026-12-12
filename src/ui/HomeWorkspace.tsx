"use client";

import Link from "next/link";
import { getUiText } from "./extraCopy";
import { HeroScene } from "./HeroScene";
import { HomeSections } from "./HomeSections";
import { ArrowIcon, MessageIcon } from "./Icons";
import { useLanguage } from "./LanguageContext";
import { SiteShell } from "./SiteShell";

// Home: the watch-post scene, the motto, one main button and a quieter link.
// The checks live on their own pages so the art has the room.
export function HomeWorkspace() {
  const { lang } = useLanguage();
  return (
    <SiteShell>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__art">
          <HeroScene />
        </div>
        <div className="ikat-band" aria-hidden="true" />
        <div className="frame hero__copy">
          <h1 id="hero-title" className="display hero__title">
            {getUiText("home.tagline", lang)}
          </h1>
          <div className="hero__actions">
            <Link href="/check" className="btn btn--primary btn--big">
              <MessageIcon />
              <span>{getUiText("home.primary", lang)}</span>
            </Link>
            <Link href="/paid" className="hero__paid">
              <span>{getUiText("action.paid", lang)}</span>
              <ArrowIcon />
            </Link>
          </div>
        </div>
      </section>
      <HomeSections lang={lang} />
    </SiteShell>
  );
}
