import type { SpeechToText, SpeechTranscription } from "@/application/ports";
import {
  type CallLanguageCode,
  type GnaniErrorKind,
  mapGnaniFailure,
  validateCallAudio,
} from "@/domain/callAudio";

export const GNANI_BASE_URL = "https://api.vachana.ai";
export const GNANI_MODEL = "prisma-v3.0";
export const GNANI_TIMEOUT_MS = 15_000;

export class GnaniClientError extends Error {
  constructor(
    public readonly kind: GnaniErrorKind,
    message: string,
  ) {
    super(message);
    this.name = "GnaniClientError";
  }
}

export interface GnaniClientOptions {
  apiKey: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

interface GnaniSttResponse {
  success?: boolean;
  request_id?: string;
  transcript?: string;
  detected_language_code?: string;
  processing_time?: number;
}

function isAbortOrTimeout(cause: unknown): boolean {
  if (!(cause instanceof Error)) return false;
  return cause.name === "TimeoutError" || cause.name === "AbortError";
}

export class GnaniSpeechToText implements SpeechToText {
  constructor(private readonly options: GnaniClientOptions) {}

  async transcribe(
    audio: Uint8Array,
    mime: string,
    languageCode: CallLanguageCode = "indic-auto",
  ): Promise<SpeechTranscription> {
    const checked = validateCallAudio({
      sizeBytes: audio.byteLength,
      mimeType: mime,
    });
    const extension = checked.ok ? checked.extension : "wav";
    const normalizedMime = checked.ok ? checked.normalizedMime : mime;

    const form = new FormData();
    const copy = new Uint8Array(audio);
    form.append(
      "audio_file",
      new Blob([copy], { type: normalizedMime }),
      `recording.${extension}`,
    );
    form.append("model", GNANI_MODEL);
    form.append("language_code", languageCode);

    const baseUrl = (this.options.baseUrl ?? GNANI_BASE_URL).replace(/\/$/, "");
    const fetchFn = this.options.fetchImpl ?? fetch;

    let res: Response;
    try {
      res = await fetchFn(`${baseUrl}/stt/v3`, {
        method: "POST",
        headers: {
          "X-API-Key-ID": this.options.apiKey,
        },
        body: form,
        signal: AbortSignal.timeout(GNANI_TIMEOUT_MS),
      });
    } catch (cause) {
      // The abort is a DOMException whose message is getter-only; Next's dev
      // logger assigns err.message and crashes on it. Rethrow a plain Error.
      const kind: GnaniErrorKind = isAbortOrTimeout(cause)
        ? "timeout"
        : "other";
      const name = cause instanceof Error ? cause.name : "UnknownError";
      throw new GnaniClientError(kind, `Gnani request failed: ${name}`);
    }

    if (!res.ok) {
      const errorType = await res
        .json()
        .then((j: { error?: { type?: string } }) => j?.error?.type)
        .catch(() => undefined);
      throw new GnaniClientError(
        mapGnaniFailure(res.status, errorType),
        `Gnani request failed with status ${res.status}`,
      );
    }

    let body: GnaniSttResponse;
    try {
      body = (await res.json()) as GnaniSttResponse;
    } catch {
      throw new GnaniClientError("other", "Gnani response was not valid JSON");
    }

    if (body.success === false || typeof body.transcript !== "string") {
      throw new GnaniClientError("other", "Gnani response missing transcript");
    }

    return {
      transcript: body.transcript,
      language: body.detected_language_code ?? languageCode,
    };
  }
}

export function createGnaniClient(): SpeechToText | null {
  const apiKey = process.env.GNANI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GnaniSpeechToText({
    apiKey,
    baseUrl: process.env.GNANI_BASE_URL?.trim() || GNANI_BASE_URL,
  });
}
