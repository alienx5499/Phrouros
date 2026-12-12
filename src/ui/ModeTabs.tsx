import { type KeyboardEvent, useRef } from "react";

export interface ModeTab<T extends string> {
  id: T;
  label: string;
}

/** Two or more tabs: arrow keys, Home and End move and select; the panel ids are `${id}-panel`. */
export function ModeTabs<T extends string>({
  tabs,
  current,
  onSelect,
  label,
}: {
  tabs: ModeTab<T>[];
  current: T;
  onSelect: (id: T) => void;
  label: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (e: KeyboardEvent) => {
    const at = tabs.findIndex((t) => t.id === current);
    const next = {
      ArrowRight: (at + 1) % tabs.length,
      ArrowLeft: (at - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const tab = tabs[next];
    if (!tab) return;
    onSelect(tab.id);
    refs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className="mode-tabs">
      {tabs.map((tab, i) => (
        <button
          key={tab.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="tab"
          id={`${tab.id}-tab`}
          aria-selected={tab.id === current}
          aria-controls={`${tab.id}-panel`}
          tabIndex={tab.id === current ? 0 : -1}
          className="mode-tabs__tab"
          onClick={() => onSelect(tab.id)}
          onKeyDown={onKeyDown}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
