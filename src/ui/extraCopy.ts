import extraData from "@data/ui-extra.json";
import { selectCopy } from "@/domain/copy";
import type { Language } from "@/domain/types";

interface ExtraCopyEntry {
  en: string;
  or: string;
  reviewed: boolean;
  status?: "needs-native-review";
}

// Strings added with the redesign live in data/ui-extra.json beside ui.json.
// Odia written for them is flagged "needs-native-review" until a native
// writer signs it off.
export const EXTRA_COPY = extraData as Record<string, ExtraCopyEntry>;

export function getUiText(key: string, lang: Language): string {
  const extra = EXTRA_COPY[key];
  if (extra) {
    return lang === "or" ? extra.or : extra.en;
  }
  return selectCopy(key, lang).text;
}
