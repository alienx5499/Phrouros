"use client";

import ncrpData from "@data/ncrp.json";
import patternsData from "@data/patterns.json";
import Image from "next/image";
import { getUiText } from "./extraCopy";
import { useLanguage } from "./LanguageContext";
import { ScribbleLink } from "./ScribbleLink";

// One link per publisher behind the scam patterns, read from the rules data.
const SOURCES = [
  ...new Map(
    patternsData
      .flatMap((p) => p.sources)
      .map((s) => [new URL(s.url).hostname.replace(/^www\./, ""), s.url]),
  ),
];

// What Phrouros runs on. Marks are official: Prune's app icon from
// withprune.com/icon.png, Next.js and Bun from their press kits, Gnani's
// wordmark from the gnani.ai site header, Graphify's icon from its repo
// (Graphify-Labs/graphify, docs/logo-icon.svg), the rest from the
// simple-icons package (16.40) in each brand's own colour.
const BUILT_WITH = [
  {
    name: "Prune",
    href: "https://www.withprune.com",
    logo: "prune.png",
    use: "prune",
  },
  {
    name: "Gemini",
    href: "https://ai.google.dev",
    logo: "gemini.svg",
    use: "gemini",
  },
  {
    name: "Gnani.ai",
    href: "https://www.gnani.ai",
    logo: "gnani.svg",
    use: "gnani",
    mark: true,
  },
  {
    name: "Graphify",
    href: "https://graphify.com",
    logo: "graphify.svg",
    use: "graphify",
  },
  {
    name: "Vercel",
    href: "https://vercel.com",
    logo: "vercel.svg",
    use: "vercel",
  },
  {
    name: "Next.js",
    href: "https://nextjs.org",
    logo: "nextjs.svg",
    use: "next",
    mark: true,
  },
  { name: "React", href: "https://react.dev", logo: "react.svg", use: "react" },
  {
    name: "TypeScript",
    href: "https://www.typescriptlang.org",
    logo: "typescript.svg",
    use: "ts",
  },
  { name: "Bun", href: "https://bun.sh", logo: "bun.svg", use: "bun" },
  {
    name: "Vitest",
    href: "https://vitest.dev",
    logo: "vitest.svg",
    use: "vitest",
  },
  {
    name: "Biome",
    href: "https://biomejs.dev",
    logo: "biome.svg",
    use: "biome",
  },
  {
    name: "Noto Sans Oriya",
    href: "https://fonts.google.com/noto/specimen/Noto+Sans+Oriya",
    logo: "googlefonts.svg",
    use: "noto",
  },
] as const;

const COLUMNS = [
  {
    key: "footer.use",
    links: [
      { href: "/check", key: "action.check" },
      { href: "/check?mode=call", key: "nav.call" },
      { href: "/paid", key: "nav.paid" },
      { href: "/decrypt", key: "nav.decrypt" },
    ],
  },
  {
    key: "footer.learn",
    links: [
      { href: "/#how", key: "about.how" },
      { href: "/#scams", key: "home.scamsTitle" },
      { href: "/#faq", key: "home.faqTitle" },
      { href: "/privacy", key: "privacy.title" },
    ],
  },
] as const;

export function SiteFooter() {
  const { lang } = useLanguage();

  return (
    <footer className="site-footer">
      <div className="footer-scene" aria-hidden="true">
        <Image
          src="/art/readme-banner.webp"
          alt=""
          fill
          quality={65}
          loading="lazy"
          sizes="100vw"
          className="footer-scene__plate"
        />
        <span className="walker">
          <Image
            src="/art/elder-walk-1.webp"
            alt=""
            width={503}
            height={720}
            sizes="120px"
          />
          <Image
            src="/art/elder-walk-2.webp"
            alt=""
            width={488}
            height={720}
            sizes="120px"
          />
          <Image
            src="/art/elder-walk-3.webp"
            alt=""
            width={407}
            height={720}
            sizes="120px"
          />
        </span>
      </div>
      <div className="ikat-band" aria-hidden="true" />

      <div className="footer-body">
        <div className="frame footer-top">
          <div className="footer-sign">
            <p className="footer-mark">
              <Image
                src="/logo.svg"
                alt=""
                width={34}
                height={41}
                unoptimized
                className="footer-mark__logo"
              />
              <span className="wordmark">Phrouros</span>
            </p>
            <p>{getUiText("home.rule", lang)}</p>
            <a href={`tel:${ncrpData.helpline}`} className="footer-call">
              <span className="footer-call__num num">{ncrpData.helpline}</span>
              <span>{getUiText("call.title", lang)}</span>
            </a>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.key} aria-label={getUiText(col.key, lang)}>
              <h2 className="footer-title">{getUiText(col.key, lang)}</h2>
              <ul className="footer-links">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <ScribbleLink href={l.href}>
                      {getUiText(l.key, lang)}
                    </ScribbleLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h2 className="footer-title">{getUiText("footer.help", lang)}</h2>
            <ul className="footer-links">
              <li>
                <ScribbleLink href={`tel:${ncrpData.helpline}`}>
                  <span className="num">{ncrpData.helpline}</span>
                </ScribbleLink>
              </li>
              <li>
                <ScribbleLink href={ncrpData.portal}>
                  <span className="latn">cybercrime.gov.in</span>
                </ScribbleLink>
              </li>
            </ul>
          </div>
        </div>

        <div className="frame footer-credits">
          <section className="built-with" aria-labelledby="built-title">
            <h2 id="built-title" className="footer-title">
              {getUiText("footer.builtWith", lang)}
            </h2>
            <ul>
              {BUILT_WITH.map((t) => (
                <li key={t.name}>
                  <a
                    className="logo-chip"
                    href={t.href}
                    target="_blank"
                    rel="noreferrer"
                    title={getUiText(`footer.use.${t.use}`, lang)}
                  >
                    <Image
                      src={`/logos/${t.logo}`}
                      alt={"mark" in t ? t.name : ""}
                      width={80}
                      height={20}
                      unoptimized
                      className={`logo-chip__img logo-chip__img--${t.use}`}
                    />
                    {"mark" in t ? null : (
                      <span className="latn">{t.name}</span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section className="footer-sources" aria-labelledby="sources-title">
            <h2 id="sources-title" className="footer-title">
              {getUiText("footer.sources", lang)}
            </h2>
            <ul className="footer-sources__list">
              {SOURCES.map(([host, url]) => (
                <li key={host}>
                  <ScribbleLink href={url}>
                    <span className="latn">{host}</span>
                  </ScribbleLink>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="patta-band" aria-hidden="true" />
        <div className="frame footer-last">
          <p>{getUiText("home.stored", lang)}</p>
          <p>
            <ScribbleLink href="/privacy">
              {getUiText("nav.privacy", lang)}
            </ScribbleLink>
          </p>
        </div>
      </div>
    </footer>
  );
}
