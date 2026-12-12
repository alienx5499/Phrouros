import type { ReactNode } from "react";
import type { RedFlagMatch } from "@/domain/types";
import { withMaskedChips } from "./maskedChips";

// Wraps each flagged span of the text in a threat mark, in reading order.
export function renderHighlightedMessage(
  text: string,
  flags: RedFlagMatch[],
  hiddenLabel?: string,
): ReactNode {
  // Masked values become chips when the caller gives the word for "hidden".
  const plain = (t: string): ReactNode =>
    hiddenLabel ? withMaskedChips(t, hiddenLabel) : t;
  const spans = flags
    .filter((f) => f.span[1] > f.span[0])
    .sort((a, b) => a.span[0] - b.span[0]);

  if (spans.length === 0) return plain(text);

  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (let i = 0; i < spans.length; i++) {
    const span = spans[i];
    if (!span) continue;
    const start = Math.max(cursor, span.span[0]);
    const end = Math.max(start, span.span[1]);
    if (start > cursor) {
      nodes.push(plain(text.slice(cursor, start)));
    }
    if (end > start) {
      nodes.push(
        <mark key={`${span.id}-${start}`} className="threat-mark">
          {plain(text.slice(start, end))}
        </mark>,
      );
    }
    cursor = end;
  }
  if (cursor < text.length) {
    nodes.push(plain(text.slice(cursor)));
  }
  return nodes;
}
