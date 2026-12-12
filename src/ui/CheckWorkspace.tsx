"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import type { CheckMessageResult } from "@/application/checkMessage";
import { getUiText } from "./extraCopy";
import { HeroScene } from "./HeroScene";
import { HomeSections } from "./HomeSections";
import { useLanguage } from "./LanguageContext";
import { PendingNote } from "./PendingNote";
import { SiteShell } from "./SiteShell";
import { useRequestSignal } from "./useRequestSignal";
import { VerdictView } from "./VerdictView";

export function CheckWorkspace() {
  const { lang } = useLanguage();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [result, setResult] = useState<CheckMessageResult | null>(null);
  const nextSignal = useRequestSignal();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setErrorKey("check.empty");
      return;
    }
    setBusy(true);
    setErrorKey(null);
    const signal = nextSignal();
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal,
      });
      if (!res.ok) {
        setErrorKey(res.status === 429 ? "error.rateLimit" : "error.network");
        return;
      }
      const data = (await res.json()) as CheckMessageResult;
      setResult(data);
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setErrorKey("error.network");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SiteShell>
      {result ? (
        <VerdictView
          text={text.trim()}
          verdict={result.verdict}
          modelExplanation={result.modelExplanation}
          receipt={result.receipt}
          lang={lang}
          onReset={() => setResult(null)}
        />
      ) : (
        <>
          <section className="hero" id="check" aria-labelledby="hero-title">
            <div className="frame hero__inner">
              <h1 id="hero-title" className="display hero__title">
                {getUiText("home.tagline", lang)}
              </h1>
              <form onSubmit={handleSubmit} className="check-form">
                <label htmlFor="check-message-input" className="lead">
                  {getUiText("check.label", lang)}
                </label>
                <textarea
                  id="check-message-input"
                  className="textarea textarea--hero"
                  value={text}
                  onChange={(ev) => setText(ev.target.value)}
                  maxLength={4000}
                  aria-describedby="check-hint"
                />
                <p id="check-hint" className="small">
                  {getUiText("check.hint", lang)}
                </p>
                {errorKey && (
                  <div className="error-box" role="alert">
                    {getUiText(errorKey, lang)}
                  </div>
                )}
                <div className="btn-row">
                  <button
                    type="submit"
                    className="btn btn--primary btn--big"
                    disabled={busy}
                  >
                    {getUiText(busy ? "check.busy" : "check.submit", lang)}
                  </button>
                  <Link href="/paid" className="btn btn--secondary btn--big">
                    {getUiText("action.paid", lang)}
                  </Link>
                </div>
                {busy && <PendingNote text={getUiText("check.pendingNote", lang)} />}
              </form>
            </div>
            <div className="hero__art">
              <HeroScene />
            </div>
          </section>
          <HomeSections lang={lang} />
        </>
      )}
    </SiteShell>
  );
}
