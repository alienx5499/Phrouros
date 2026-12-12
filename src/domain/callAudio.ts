import { selectCopy } from "./copy";

export const CALL_MAX_DURATION_SECONDS = 30;
export const CALL_MAX_AUDIO_BYTES = 10 * 1024 * 1024;

// Exactly what Gnani STT accepts; the browser converts anything else to WAV.
export const CALL_ALLOWED_EXTENSIONS = [
  "wav",
  "mp3",
  "ogg",
  "flac",
  "aac",
  "m4a",
] as const;

export type CallAudioExtension = (typeof CALL_ALLOWED_EXTENSIONS)[number];

const MIME_TO_EXTENSION: Record<string, CallAudioExtension> = {
  "audio/wav": "wav",
  "audio/wave": "wav",
  "audio/x-wav": "wav",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/ogg": "ogg",
  "application/ogg": "ogg",
  "audio/flac": "flac",
  "audio/x-flac": "flac",
  "audio/aac": "aac",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/m4a": "m4a",
};

const EXTENSION_TO_MIME: Record<CallAudioExtension, string> = {
  wav: "audio/wav",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  flac: "audio/flac",
  aac: "audio/aac",
  m4a: "audio/mp4",
};

export const CALL_LANGUAGES = [
  "indic-auto",
  "hi-IN",
  "en-IN",
  "bn-IN",
  "gu-IN",
  "kn-IN",
  "ml-IN",
  "mr-IN",
  "pa-IN",
  "ta-IN",
  "te-IN",
] as const;

export type CallLanguageCode = (typeof CALL_LANGUAGES)[number];

const CALL_LANGUAGE_SET = new Set<string>(CALL_LANGUAGES);
const ALLOWED_EXTENSION_SET = new Set<string>(CALL_ALLOWED_EXTENSIONS);

export interface CallAudioInput {
  sizeBytes: number;
  mimeType: string;
  filename?: string;
}

export type CallAudioValidation =
  | {
      ok: true;
      normalizedMime: string;
      extension: CallAudioExtension;
    }
  | {
      ok: false;
      reason: "empty" | "too_large" | "unsupported_format";
      status: 400 | 413;
    };

export function normalizeMimeType(mime: string): string {
  return mime.split(";")[0]?.trim().toLowerCase() ?? "";
}

function extractExtension(
  filename: string | undefined,
): CallAudioExtension | null {
  if (!filename) return null;
  const dot = filename.lastIndexOf(".");
  if (dot < 0 || dot === filename.length - 1) return null;
  const ext = filename
    .slice(dot + 1)
    .trim()
    .toLowerCase();
  return ALLOWED_EXTENSION_SET.has(ext) ? (ext as CallAudioExtension) : null;
}

export function validateCallAudio(input: CallAudioInput): CallAudioValidation {
  if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0) {
    return { ok: false, reason: "empty", status: 400 };
  }
  if (input.sizeBytes > CALL_MAX_AUDIO_BYTES) {
    return { ok: false, reason: "too_large", status: 413 };
  }

  const baseMime = normalizeMimeType(input.mimeType);
  const extFromMime = baseMime ? MIME_TO_EXTENSION[baseMime] : undefined;
  if (extFromMime) {
    return {
      ok: true,
      normalizedMime: baseMime,
      extension: extFromMime,
    };
  }

  if (!baseMime || baseMime === "application/octet-stream") {
    const extFromName = extractExtension(input.filename);
    if (extFromName) {
      return {
        ok: true,
        normalizedMime: EXTENSION_TO_MIME[extFromName],
        extension: extFromName,
      };
    }
  }

  return { ok: false, reason: "unsupported_format", status: 400 };
}

export function validateCallLanguage(
  code: string | null | undefined,
): { ok: true; languageCode: CallLanguageCode } | { ok: false } {
  if (code === null || code === undefined || code.trim() === "") {
    return { ok: true, languageCode: "indic-auto" };
  }
  const trimmed = code.trim();
  if (CALL_LANGUAGE_SET.has(trimmed)) {
    return { ok: true, languageCode: trimmed as CallLanguageCode };
  }
  return { ok: false };
}

export type GnaniErrorKind =
  | "unauthorized"
  | "too_long"
  | "rate_limited"
  | "timeout"
  | "unavailable"
  | "invalid_audio"
  | "other";

const GNANI_ERROR_STATUS: Record<GnaniErrorKind, number> = {
  unauthorized: 502,
  too_long: 413,
  rate_limited: 429,
  timeout: 504,
  unavailable: 503,
  invalid_audio: 400,
  other: 502,
};

/** Gnani's error `type` is more precise than the status (a too-long clip is a 400). */
export function mapGnaniFailure(
  status: number,
  errorType?: string,
): GnaniErrorKind {
  if (errorType === "MAX_AUDIO_DURATION_EXCEEDED") return "too_long";
  if (errorType === "UNSUPPORTED_AUDIO_FORMAT") return "invalid_audio";
  return mapGnaniHttpStatus(status);
}

export function mapGnaniHttpStatus(status: number): GnaniErrorKind {
  if (status === 401 || status === 403) return "unauthorized";
  if (status === 413) return "too_long";
  if (status === 429) return "rate_limited";
  if (status === 408 || status === 504) return "timeout";
  if (status === 400 || status === 415 || status === 422)
    return "invalid_audio";
  return "other";
}

export function mapGnaniError(kind: GnaniErrorKind): {
  status: number;
  en: string;
  or: string;
} {
  const key = `call.error.${kind}`;
  return {
    status: GNANI_ERROR_STATUS[kind],
    en: selectCopy(key, "en").text,
    or: selectCopy(key, "or").text,
  };
}
