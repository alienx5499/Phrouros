"use client";

import { type FormEvent, useEffect, useRef } from "react";
import type { Language } from "@/domain/types";
import { getUiText } from "./extraCopy";
import { SpinnerIcon } from "./Icons";
import { PendingNote } from "./PendingNote";

export function CheckForm({
  lang,
  text,
  onTextChange,
  busy,
  errorKey,
  onSubmit,
  focusOnMount,
}: {
  lang: Language;
  text: string;
  onTextChange: (text: string) => void;
  busy: boolean;
  errorKey: string | null;
  onSubmit: (e: FormEvent) => void;
  focusOnMount: boolean;
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  // Arriving here means "I have a message": the cursor is already in the box.
  // Read once: later switches to this tab must leave focus on the tab itself.
  const onArrival = useRef(focusOnMount);
  useEffect(() => {
    if (onArrival.current) box.current?.focus();
  }, []);

  return (
    <form onSubmit={onSubmit} className="check-form" aria-busy={busy}>
      <label htmlFor="check-message-input" className="lead">
        {getUiText("check.label", lang)}
      </label>
      <textarea
        ref={box}
        id="check-message-input"
        className="textarea textarea--hero"
        value={text}
        onChange={(ev) => onTextChange(ev.target.value)}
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
          {busy && <SpinnerIcon />}
          <span>{getUiText(busy ? "check.busy" : "check.submit", lang)}</span>
        </button>
      </div>
      {busy && <PendingNote text={getUiText("check.pendingNote", lang)} />}
    </form>
  );
}
