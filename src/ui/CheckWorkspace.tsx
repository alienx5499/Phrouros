"use client";

import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useState } from "react";
import type { CheckCallResult } from "@/application/checkCallRecording";
import type { CheckMessageResult } from "@/application/checkMessage";
import { CallSaid } from "./CallSaid";
import { CheckForm } from "./CheckForm";
import { getUiText } from "./extraCopy";
import { useLanguage } from "./LanguageContext";
import { ModeTabs } from "./ModeTabs";
import { SiteShell } from "./SiteShell";
import { useRequestSignal } from "./useRequestSignal";
import { VerdictView } from "./VerdictView";

// The recorder loads the first time the Call tab opens; it needs the browser's audio APIs.
const LazyCallCheckPanel = dynamic(
  () => import("./CallCheckPanel").then((m) => m.CallCheckPanel),
  { ssr: false },
);

type Mode = "message" | "call";

export function CheckWorkspace() {
  const { lang } = useLanguage();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [result, setResult] = useState<CheckMessageResult | null>(null);
  const [call, setCall] = useState<CheckCallResult | null>(null);
  const [voiceOff, setVoiceOff] = useState(false);
  const nextSignal = useRequestSignal();
  // The tab lives in the URL (/check?mode=call), so links can open either.
  const router = useRouter();
  const mode: Mode =
    useSearchParams().get("mode") === "call" ? "call" : "message";
  // Once opened, the call tab stays mounted so a recording survives a switch.
  const [callOpened, setCallOpened] = useState(mode === "call");
  if (mode === "call" && !callOpened) setCallOpened(true);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setErrorKey("error.empty");
      return;
    }
    if (trimmed.length > 4000) {
      setErrorKey("error.long");
      return;
    }
    setBusy(true);
    setErrorKey(null);
    const signal = nextSignal();
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
        signal,
      });
      if (res.status === 429) {
        setErrorKey("error.busy");
        return;
      }
      if (!res.ok) {
        setErrorKey("error.other");
        return;
      }
      const data = (await res.json()) as CheckMessageResult;
      setResult(data);
      window.scrollTo({ top: 0 });
    } catch {
      // A cancelled request (reload, leaving) is not a failure to report.
      if (!signal.aborted) setErrorKey("error.other");
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setResult(null);
    setCall(null);
  };

  return (
    <SiteShell>
      {/* Mounted before any result so screen readers hear a call verdict. */}
      <p className="sr-only" role="status">
        {call && result
          ? getUiText(
              result.verdict.kind === "suspicious"
                ? "verdict.suspicious"
                : "verdict.none",
              lang,
            )
          : ""}
      </p>
      {result ? (
        <>
          <VerdictView
            text={call ? call.transcript : text.trim()}
            verdict={result.verdict}
            modelExplanation={result.modelExplanation}
            receipt={result.receipt}
            lang={lang}
            onReset={reset}
          />
          {call && <CallSaid call={call} lang={lang} />}
        </>
      ) : (
        <section className="task-page" aria-labelledby="check-title">
          <div className="frame task-page__inner">
            <h1 id="check-title" className="display">
              {getUiText("check.title", lang)}
            </h1>
            <ModeTabs
              label={getUiText("check.title", lang)}
              current={mode}
              onSelect={(id) =>
                router.replace(id === "call" ? "/check?mode=call" : "/check", {
                  scroll: false,
                })
              }
              tabs={[
                { id: "message", label: getUiText("check.tabMessage", lang) },
                { id: "call", label: getUiText("check.tabCall", lang) },
              ]}
            />
            <div
              role="tabpanel"
              id="message-panel"
              aria-labelledby="message-tab"
              hidden={mode !== "message"}
              className="task-page__panel"
            >
              <CheckForm
                lang={lang}
                text={text}
                onTextChange={setText}
                busy={busy}
                errorKey={errorKey}
                onSubmit={handleSubmit}
                focusOnMount={mode === "message"}
              />
            </div>
            <div
              role="tabpanel"
              id="call-panel"
              aria-labelledby="call-tab"
              hidden={mode !== "call"}
              className="task-page__panel"
            >
              {voiceOff ? (
                <div className="error-box" role="alert">
                  {getUiText("call.unavailable", lang)}
                </div>
              ) : (
                callOpened && (
                  <LazyCallCheckPanel
                    lang={lang}
                    onResult={(data) => {
                      setCall(data);
                      setResult(data);
                      window.scrollTo({ top: 0 });
                    }}
                    onUnavailable={() => setVoiceOff(true)}
                  />
                )
              )}
            </div>
          </div>
        </section>
      )}
    </SiteShell>
  );
}
