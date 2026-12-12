import patternsData from "@data/patterns.json";
import { analyzeMessage } from "./patterns";
import type { Language, PatternId, RedFlagId, RedFlagMatch } from "./types";

// Flags that name what the scammer wants from you, as opposed to how they scare you.
const ASK_FLAGS: ReadonlySet<RedFlagId> = new Set<RedFlagId>([
  "pay_to_personal_upi_or_account",
  "asks_otp_pin_password",
  "asks_remote_access_app",
  "asks_money_to_verify",
  "fee_to_claim_prize",
  "pay_to_earn_task",
  "relative_emergency_money",
]);

export interface ScamProfile {
  id: PatternId;
  example: string;
  exampleLang: Language;
  /** Spans the pattern engine itself flags in the example. */
  marks: RedFlagMatch[];
  asks: RedFlagId[];
  warns: RedFlagId[];
  sourceHost: string;
  sourceUrl: string;
}

const ODIA = /[଀-୿]/;

/** Built from data/patterns.json only: its own examples, flags and first source. */
export function scamProfile(id: PatternId, lang: Language): ScamProfile {
  const p = patternsData.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown pattern ${id}`);
  const scored = p.examples.map((text) => ({
    text,
    lang: (ODIA.test(text) ? "or" : "en") as Language,
    marks: analyzeMessage(text).flags,
  }));
  // Prefer an example in the reader's language, then the one the engine flags most.
  scored.sort(
    (a, b) =>
      Number(b.lang === lang) - Number(a.lang === lang) ||
      b.marks.length - a.marks.length,
  );
  const best = scored[0];
  if (!best) throw new Error(`Pattern ${id} has no example`);
  const flags = p.redFlags as RedFlagId[];
  const source = p.sources[0];
  return {
    id,
    example: best.text,
    exampleLang: best.lang,
    marks: best.marks,
    asks: flags.filter((f) => ASK_FLAGS.has(f)),
    warns: flags.filter((f) => !ASK_FLAGS.has(f)),
    sourceHost: source
      ? new URL(source.url).hostname.replace(/^www\./, "")
      : "",
    sourceUrl: source?.url ?? "",
  };
}
