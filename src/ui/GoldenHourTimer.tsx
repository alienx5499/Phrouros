import { type CSSProperties, useEffect, useState } from "react";
import { formatElapsed } from "@/domain/rescue";
import type { GoldenHourStage, Language } from "@/domain/types";
import { getUiText } from "./extraCopy";

// The clock that rides beside the steps and the form: sticky in the left
// column on wide screens, a slim bar on the bottom edge of a phone. The hour
// bar fills with the same sink value that sinks the bowl in the scene.
// True while the element with this id is on screen. Starts true so the
// server render already hides the bar's call next to the title band's.
function useOnScreen(id: string): boolean {
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const el = document.getElementById(id);
    if (!el) return;
    const io = new IntersectionObserver(([entry]) =>
      setOnScreen(entry?.isIntersecting ?? false),
    );
    io.observe(el);
    return () => io.disconnect();
  }, [id]);
  return onScreen;
}

export function GoldenHourTimer({
  elapsedMinutes,
  stage,
  sink,
  paidAt,
  lang,
  heroCallId,
}: {
  elapsedMinutes: number | null;
  stage: GoldenHourStage;
  sink: number | null;
  paidAt: Date | null;
  lang: Language;
  heroCallId: string;
}) {
  const known = elapsedMinutes !== null;
  // On a phone only one "Call 1930 now" shows at a time: the bar's own call
  // steps aside while the title band's call is on screen.
  const heroCallOnScreen = useOnScreen(heroCallId);
  return (
    <div
      className={
        heroCallOnScreen ? "timer-card timer-card--hero-call" : "timer-card"
      }
    >
      <p className="timer-card__label">{getUiText("rescue.elapsed", lang)}</p>
      <p className={known ? "timer-card__digits num" : "timer-card__unknown"}>
        {known
          ? formatElapsed(elapsedMinutes, lang)
          : getUiText("rescue.timeUnknownShort", lang)}
      </p>
      {paidAt && (
        <p className="timer-card__since">
          {getUiText("rescue.since", lang).replace(
            "{t}",
            paidAt.toLocaleString(lang === "or" ? "or-IN" : "en-IN", {
              hour: "numeric",
              minute: "2-digit",
              day: "numeric",
              month: "short",
            }),
          )}
        </p>
      )}
      <div
        className="hour-bar"
        aria-hidden="true"
        style={{ "--sink": sink ?? 0 } as CSSProperties}
      >
        <span className="hour-bar__fill" />
        <span className="hour-bar__ends">
          <span className="num">0</span>
          <span>{getUiText("rescue.hourBarEnd", lang)}</span>
        </span>
      </div>
      <p className="timer-card__stage" aria-live="polite">
        {/* The card's own button already says "Call 1930 now". */}
        {getUiText(
          stage === "call_now" ? "rescue.stageNow" : `stage.${stage}`,
          lang,
        )}
      </p>
      {!known && (
        <a href="#paid-when" className="timer-card__hint">
          {getUiText("rescue.timerHint", lang)}
        </a>
      )}
      <a href="tel:1930" className="btn btn--paper timer-card__call">
        {getUiText("paid.call1930", lang)}
      </a>
    </div>
  );
}
