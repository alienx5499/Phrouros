import banksData from "@data/banks.json";

export interface PayeeOption {
  en: string;
  or: string;
  kind: "bank" | "app";
  alias: string[];
  nowEn?: string;
  nowOr?: string;
}

export const PAYEE_OPTIONS = banksData.items as PayeeOption[];

const fold = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu, "");

const INDEXED_PAYEES = PAYEE_OPTIONS.map((option) => ({
  option,
  folded: [option.en, option.or, ...option.alias].map(fold),
}));

/** Options whose English name, Odia name or short form contains the query. */
export function searchPayees(query: string): PayeeOption[] {
  const q = fold(query);
  if (!q) return PAYEE_OPTIONS;
  const matches: PayeeOption[] = [];
  for (const entry of INDEXED_PAYEES) {
    if (entry.folded.some((name) => name.includes(q))) {
      matches.push(entry.option);
    }
  }
  return matches;
}
