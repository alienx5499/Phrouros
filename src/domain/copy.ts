import patternsData from "@data/patterns.json";
import scriptsData from "@data/scripts.json";
import uiData from "@data/ui.json";
import type { Language, PatternId } from "./types";

interface CopyEntry {
  en: string;
  or: string;
  orLatn: string;
  reviewed: boolean;
}

const uiEntries = uiData as Record<string, CopyEntry>;
const scriptEntries = scriptsData as Record<string, CopyEntry>;

const patternsById = new Map(patternsData.map((p) => [p.id, p]));
const copyCache = new Map<string, { text: string; reviewed: boolean }>();
const patternNameCache = new Map<string, string>();

export function selectCopy(
  key: string,
  lang: Language,
): { text: string; reviewed: boolean } {
  const cacheKey = `${lang}:${key}`;
  const cached = copyCache.get(cacheKey);
  if (cached) return cached;

  const entry = uiEntries[key] ?? scriptEntries[key];
  const result = entry
    ? {
        text: lang === "or" ? entry.or : entry.en,
        reviewed: entry.reviewed,
      }
    : { text: key, reviewed: false };

  copyCache.set(cacheKey, result);
  return result;
}

export function getPatternName(patternId: PatternId, lang: Language): string {
  const cacheKey = `${lang}:${patternId}`;
  const cached = patternNameCache.get(cacheKey);
  if (cached) return cached;

  const found = patternsById.get(patternId);
  const name = !found
    ? patternId
    : lang === "or"
      ? found.name.or
      : found.name.en;
  patternNameCache.set(cacheKey, name);
  return name;
}

export function getPatternExplanation(
  patternId: PatternId | null,
  lang: Language,
): { text: string; reviewed: boolean } {
  const key = patternId ? `pattern.${patternId}` : "suspicious_generic";
  return selectCopy(key, lang);
}

export function hasEmOrEnDash(key: string, lang: Language): boolean {
  const { text } = selectCopy(key, lang);
  return /[\u2013\u2014]/.test(text);
}
