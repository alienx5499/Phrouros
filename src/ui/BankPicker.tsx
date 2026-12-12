"use client";

import { type KeyboardEvent, useId, useState } from "react";
import { type PayeeOption, searchPayees } from "@/domain/banks";
import type { Language } from "@/domain/types";
import { getUiText } from "./extraCopy";

// A searchable list of banks and payment apps (ARIA 1.2 combobox). The last
// option keeps whatever was typed, so any bank not listed still works.
export function BankPicker({
  id,
  value,
  onChange,
  lang,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  lang: Language;
  describedBy?: string;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const matches = searchPayees(value);
  // The free-text "Other" row is always last; it is index matches.length.
  const count = matches.length + 1;
  const optId = (i: number) => `${listId}-o${i}`;

  const pick = (i: number) => {
    const chosen = matches[i];
    if (chosen) onChange(chosen.en);
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((a) => (a + step + count) % count);
    } else if (e.key === "Enter" && open && active >= 0) {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  };

  const row = (o: PayeeOption, i: number) => (
    // biome-ignore lint/a11y/useFocusableInteractive: focus stays on the input (aria-activedescendant)
    // biome-ignore lint/a11y/useKeyWithClickEvents: arrow keys and Enter on the input pick options
    <div
      key={o.en}
      id={optId(i)}
      role="option"
      aria-selected={i === active}
      className="picker__opt"
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => pick(i)}
    >
      <span className="picker__name">{lang === "or" ? o.or : o.en}</span>
      {lang === "or" && o.or !== o.en && (
        <span className="picker__sub latn" lang="en">
          {o.en}
        </span>
      )}
      {o.nowEn && (
        <span className="picker__sub">{lang === "or" ? o.nowOr : o.nowEn}</span>
      )}
    </div>
  );

  const banks = matches.filter((o) => o.kind === "bank");
  const apps = matches.filter((o) => o.kind === "app");

  return (
    <div className="picker">
      <input
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? optId(active) : undefined}
        aria-describedby={describedBy}
        className="input"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      <div
        id={listId}
        role="listbox"
        aria-label={getUiText("paid.bankLabel", lang)}
        className="picker__list"
        hidden={!open}
      >
        {banks.length > 0 && (
          // biome-ignore lint/a11y/useSemanticElements: an ARIA listbox group has no HTML element
          <div role="group" aria-labelledby={`${listId}-banks`}>
            <div id={`${listId}-banks`} className="picker__group">
              {getUiText("picker.banks", lang)}
            </div>
            {banks.map((o) => row(o, matches.indexOf(o)))}
          </div>
        )}
        {apps.length > 0 && (
          // biome-ignore lint/a11y/useSemanticElements: an ARIA listbox group has no HTML element
          <div role="group" aria-labelledby={`${listId}-apps`}>
            <div id={`${listId}-apps`} className="picker__group">
              {getUiText("picker.apps", lang)}
            </div>
            {apps.map((o) => row(o, matches.indexOf(o)))}
          </div>
        )}
        {/* biome-ignore lint/a11y/useFocusableInteractive: focus stays on the input (aria-activedescendant) */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: arrow keys and Enter on the input pick options */}
        <div
          id={optId(matches.length)}
          role="option"
          aria-selected={active === matches.length}
          className="picker__opt picker__opt--other"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => pick(matches.length)}
        >
          <span className="picker__name">
            {getUiText("picker.other", lang)}
          </span>
        </div>
      </div>
    </div>
  );
}
