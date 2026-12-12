"use client";

import { getUiText } from "./extraCopy";
import { useLanguage } from "./LanguageContext";
import { clampToNow, localInputValue } from "./paidTime";

/** "When did you pay?": drives the golden-hour clock. Defaults to now and never passes it. */
export function PaidWhen({
  value,
  unknown,
  now,
  onChange,
}: {
  value: string;
  unknown: boolean;
  now: Date;
  onChange: (patch: { paidAtStr?: string; unknownTime?: boolean }) => void;
}) {
  const { lang } = useLanguage();
  return (
    <div className="paid-when">
      <label htmlFor="paid-when" className="label">
        {getUiText("paid.when", lang)}
      </label>
      <input
        id="paid-when"
        type="datetime-local"
        className="input tabular-nums"
        value={value}
        // Set once the time is filled, so the server page and the browser match.
        max={value ? localInputValue(now) : undefined}
        disabled={unknown}
        aria-describedby="paid-when-hint"
        onChange={(ev) =>
          onChange({ paidAtStr: clampToNow(ev.target.value, new Date()) })
        }
      />
      <p id="paid-when-hint" className="small">
        {getUiText("paid.whenHint", lang)}
      </p>
      <label className="check-row">
        <input
          type="checkbox"
          checked={unknown}
          onChange={(ev) => onChange({ unknownTime: ev.target.checked })}
        />
        <span>{getUiText("paid.unknownTime", lang)}</span>
      </label>
    </div>
  );
}
