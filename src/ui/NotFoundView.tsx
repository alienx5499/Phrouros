"use client";

import Image from "next/image";
import Link from "next/link";
import { getUiText } from "./extraCopy";
import { useLanguage } from "./LanguageContext";
import { SiteShell } from "./SiteShell";

export function NotFoundView() {
  const { lang } = useLanguage();

  return (
    <SiteShell variant="lost">
      <section className="lost" aria-labelledby="lost-title">
        <div className="frame lost__copy">
          <h1 id="lost-title" className="display">
            {getUiText("notFound.title", lang)}
          </h1>
          <p className="lead">{getUiText("notFound.body", lang)}</p>
          <div className="btn-row">
            <Link href="/" className="btn btn--primary btn--big">
              {getUiText("notFound.home", lang)}
            </Link>
            <Link href="/paid" className="btn btn--secondary btn--big">
              {getUiText("nav.paid", lang)}
            </Link>
          </div>
        </div>
        <div className="scene scene--lost" aria-hidden="true">
          <Image
            src="/art/not-found.webp"
            alt=""
            fill
            priority
            fetchPriority="high"
            quality={65}
            sizes="100vw"
            className="scene__plate scene__plate--fade-top"
          />
          <span className="drifter">
            <Image
              src="/art/letter.webp"
              alt=""
              width={520}
              height={320}
              sizes="80px"
            />
          </span>
        </div>
      </section>
    </SiteShell>
  );
}
