import type { ReactNode } from "react";
import { LockIcon } from "./Icons";

// A hidden value in an example: a half-masked number or UPI ID ("98XXXXXX12",
// "98XXXXXX12@upi") or a bracketed placeholder ("[recruiter]").
const MASKED = /(\[[A-Za-z_ ]+\]|\b\d{0,4}X{3,}\d{0,4}(?:@[a-z]+)?)/g;

/** "98XXXXXX12@upi" read as "98XXX XXX12@upi": the digits in two groups. */
function grouped(token: string): string {
  const [digits = "", handle] = token.split("@");
  const spaced =
    digits.length > 6 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
  return handle ? `${spaced}@${handle}` : spaced;
}

function Chip({ token, hidden }: { token: string; hidden: string }) {
  const placeholder = token.startsWith("[");
  return (
    <span className="masked-chip">
      <LockIcon />
      <span
        className={placeholder ? undefined : "latn"}
        aria-hidden={!placeholder}
      >
        {placeholder ? hidden : grouped(token)}
      </span>
      {!placeholder && <span className="sr-only">{hidden}</span>}
    </span>
  );
}

/** Text with each masked value swapped for a small lock chip. */
export function withMaskedChips(text: string, hidden: string): ReactNode[] {
  return text.split(MASKED).map((part, i) =>
    i % 2 === 1 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: fixed split order
      <Chip key={i} token={part} hidden={hidden} />
    ) : (
      part
    ),
  );
}
