"use client";

import patternsData from "@data/patterns.json";
import { type KeyboardEvent, useRef, useState } from "react";
import { getPatternName } from "@/domain/copy";
import type { Language, PatternId } from "@/domain/types";
import { getUiText } from "./extraCopy";
import { ScamDetail } from "./ScamDetail";

const IDS = patternsData.map((p) => p.id as PatternId);

// All eight patterns the engine knows, as tabs; the panel shows a real
// message of that kind with the words the engine flags marked in it.
export function ScamTypes({ lang }: { lang: Language }) {
  const [current, setCurrent] = useState(0);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const id = IDS[current] ?? "digital_arrest";

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
      e.key
    ];
    if (!step) return;
    e.preventDefault();
    const next = (current + step + IDS.length) % IDS.length;
    setCurrent(next);
    tabs.current[next]?.focus();
  };

  return (
    <section className="scams" id="scams" aria-labelledby="scams-title">
      <div className="frame">
        <div className="scams__head rise">
          <h2 id="scams-title" className="head">
            {getUiText("home.scamsTitle", lang)}
          </h2>
          <p className="lead">{getUiText("scams.lead", lang)}</p>
        </div>
        <div className="scams__body">
          <div
            role="tablist"
            aria-label={getUiText("home.scamsTitle", lang)}
            aria-orientation="vertical"
            className="scams__tabs"
          >
            {IDS.map((pid, i) => (
              <button
                key={pid}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`scam-tab-${pid}`}
                aria-selected={i === current}
                aria-controls="scam-panel"
                tabIndex={i === current ? 0 : -1}
                className="scams__tab"
                onClick={() => setCurrent(i)}
                onKeyDown={onKeyDown}
              >
                {getPatternName(pid, lang)}
              </button>
            ))}
          </div>
          <div
            role="tabpanel"
            id="scam-panel"
            aria-labelledby={`scam-tab-${id}`}
            className="scams__panel"
          >
            <ScamDetail id={id} lang={lang} />
          </div>
        </div>
      </div>
    </section>
  );
}
