"use client";

import Image from "next/image";
import { getUiText } from "./extraCopy";
import { useLanguage } from "./LanguageContext";
import { MessagePath } from "./MessagePath";
import { SiteShell } from "./SiteShell";

export function PrivacyView() {
  const { lang } = useLanguage();

  return (
    <SiteShell>
      <section className="privacy" aria-labelledby="privacy-title">
        <div className="privacy__art" aria-hidden="true">
          <Image
            src="/art/watchpost-plate.webp"
            alt=""
            fill
            priority
            fetchPriority="high"
            quality={65}
            sizes="100vw"
            className="privacy__plate"
          />
        </div>
        <div className="frame privacy__head">
          <h1 id="privacy-title" className="display">
            {getUiText("privacy.title", lang)}
          </h1>
          <p className="lead">{getUiText("path.lead", lang)}</p>
        </div>
      </section>
      <section className="trust trust--page" aria-labelledby="path-title">
        <div className="frame">
          <h2 id="path-title" className="head">
            {getUiText("path.title", lang)}
          </h2>
          <MessagePath lang={lang} />
          <p className="trust__rule">{getUiText("home.rule", lang)}</p>
        </div>
      </section>
    </SiteShell>
  );
}
