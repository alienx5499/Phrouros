"use client";

import Image from "next/image";
import Link from "next/link";
import { getPatternExplanation, getPatternName } from "@/domain/copy";
import type { Language, ReceiptInfo, Verdict } from "@/domain/types";
import { getUiText } from "./extraCopy";
import { renderHighlightedMessage } from "./highlight";
import { AlertIcon, InfoShieldIcon } from "./Icons";
import { ReceiptFooter } from "./ReceiptFooter";
import { Sprite } from "./Sprite";

export function VerdictView({
  text,
  verdict,
  modelExplanation,
  receipt,
  lang,
  onReset,
}: {
  text: string;
  verdict: Verdict;
  modelExplanation: { en: string; or: string } | null;
  receipt: ReceiptInfo | null;
  lang: Language;
  onReset: () => void;
}) {
  const isSuspicious = verdict.kind === "suspicious";
  const patternName =
    isSuspicious && verdict.pattern
      ? getPatternName(verdict.pattern, lang)
      : null;

  const patternWhy = isSuspicious
    ? getPatternExplanation(verdict.pattern, lang).text
    : null;
  const aiWhy = modelExplanation
    ? lang === "or"
      ? modelExplanation.or || modelExplanation.en
      : modelExplanation.en || modelExplanation.or
    : null;

  const saveForPaid = () => {
    try {
      window.sessionStorage.setItem(
        "phrouros:lastCheck",
        JSON.stringify({ text, verdict, receipt }),
      );
    } catch {
      // Ignore storage errors.
    }
  };

  const verdictText = getUiText(
    isSuspicious ? "verdict.suspicious" : "verdict.none",
    lang,
  );

  return (
    <section
      className="verdict"
      aria-live="polite"
      data-testid="verdict-view"
      aria-labelledby="verdict-title"
    >
      <div className="frame verdict__grid">
        <div className="verdict__main">
          <p
            className={`verdict-badge ${isSuspicious ? "verdict-badge--suspicious" : "verdict-badge--none"}`}
          >
            {isSuspicious ? <AlertIcon /> : <InfoShieldIcon />}
            <span>{verdictText}</span>
          </p>
          <h1 id="verdict-title" className="display verdict__title">
            {patternName ?? verdictText}
          </h1>

          {(patternWhy || aiWhy) && (
            <div className="verdict__block">
              <h2 className="sub">{getUiText("verdict.why", lang)}</h2>
              {patternWhy && <p className="lead">{patternWhy}</p>}
              {aiWhy && <p>{aiWhy}</p>}
            </div>
          )}

          {verdict.flags.length > 0 && (
            <div className="verdict__block">
              <h2 className="sub">{getUiText("verdict.flags", lang)}</h2>
              <ul className="flag-list">
                {verdict.flags.map((flag) => (
                  <li key={flag.id}>{getUiText(`flag.${flag.id}`, lang)}</li>
                ))}
              </ul>
            </div>
          )}

          <div
            className={`verdict__block verdict__todo${isSuspicious ? " verdict__todo--mood" : ""}`}
          >
            <h2 className="sub">{getUiText("verdict.whatToDo", lang)}</h2>
            <p className="lead">{getUiText("verdict.ruleStep1", lang)}</p>
            <p className="lead">{getUiText("verdict.ruleStep2", lang)}</p>
            <p>{getUiText("home.rule", lang)}</p>
            {/* Worried, then looking up, then a hand on the chest: the
                message was caught before any money went. */}
            {isSuspicious && (
              <Sprite
                name="mood"
                width={150}
                frame={2}
                className="verdict__mood rise"
              />
            )}
          </div>

          <div className="btn-row">
            <Link
              href="/paid"
              className="btn btn--primary btn--big"
              onClick={saveForPaid}
            >
              {getUiText("action.paid", lang)}
            </Link>
            <button
              type="button"
              className="btn btn--secondary btn--big"
              onClick={onReset}
            >
              {getUiText("verdict.again", lang)}
            </button>
          </div>

          {receipt && <ReceiptFooter receipt={receipt} lang={lang} />}
        </div>

        <figure className="letter">
          <figcaption className="sub">
            {getUiText("verdict.message", lang)}
          </figcaption>
          <div className="letter__sheet">
            <p className="letter__text">
              {renderHighlightedMessage(text, verdict.flags)}
            </p>
            {isSuspicious && (
              <Image
                src="/art/flag.webp"
                alt=""
                width={476}
                height={520}
                sizes="96px"
                className="letter__flag"
              />
            )}
          </div>
          <Image
            src="/art/lens.webp"
            alt=""
            width={279}
            height={520}
            sizes="120px"
            className="letter__lens"
          />
        </figure>
      </div>
    </section>
  );
}
