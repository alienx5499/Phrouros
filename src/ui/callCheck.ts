import {
  CALL_ALLOWED_EXTENSIONS,
  CALL_MAX_DURATION_SECONDS,
  validateCallAudio,
} from "@/domain/callAudio";
import type { Language } from "@/domain/types";
import { EXTRA_COPY, getUiText } from "./extraCopy";

export interface CopyPair {
  en: string;
  or: string;
}

// The picker also offers webm and opus: Gnani refuses them, but the browser
// converts them to WAV before upload.
export const CALL_ACCEPT = [
  "audio/*",
  ...CALL_ALLOWED_EXTENSIONS.map((ext) => `.${ext}`),
  ".webm",
  ".opus",
].join(",");

// Stop half a second early: the timer ticks every 250 ms and the server
// refuses anything over 30 s.
const STOP_AT_MS = CALL_MAX_DURATION_SECONDS * 1000 - 500;

export function countdown(elapsedMs: number): { left: number; done: boolean } {
  const left = Math.ceil((CALL_MAX_DURATION_SECONDS * 1000 - elapsedMs) / 1000);
  return {
    left: Math.min(CALL_MAX_DURATION_SECONDS, Math.max(0, left)),
    done: elapsedMs >= STOP_AT_MS,
  };
}

export function copyPair(key: string): CopyPair {
  return { en: getUiText(key, "en"), or: getUiText(key, "or") };
}

/**
 * null when the file may be sent as is, "convert" when the browser must turn
 * it into WAV first (webm, opus, unknown), else the copy key to show.
 */
export function fileProblem(file: {
  name: string;
  type: string;
  size: number;
}): "convert" | "call.error.too_long" | "call.error.invalid_audio" | null {
  const check = validateCallAudio({
    sizeBytes: file.size,
    mimeType: file.type,
    filename: file.name,
  });
  if (check.ok) return null;
  if (check.reason === "too_large") return "call.error.too_long";
  return check.reason === "empty" ? "call.error.invalid_audio" : "convert";
}

/** What to show for a failed /api/check-call response. */
export function callFailure(
  status: number,
  body: unknown,
): "unavailable" | CopyPair {
  if (status === 503) return "unavailable";
  // The rate limiter and size guard answer in English only.
  if (status === 429) return copyPair("call.error.rate_limited");
  if (status === 413) return copyPair("call.error.too_long");
  const b = body as { error?: unknown; errorOr?: unknown } | null;
  if (b && typeof b.error === "string" && typeof b.errorOr === "string") {
    return { en: b.error, or: b.errorOr };
  }
  return copyPair("call.error.other");
}

export function languageName(code: string, lang: Language): string {
  const key = `call.lang.${code}`;
  return EXTRA_COPY[key] ? getUiText(key, lang) : code;
}
