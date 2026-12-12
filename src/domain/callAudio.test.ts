import { describe, expect, it } from "vitest";
import {
  CALL_ALLOWED_EXTENSIONS,
  CALL_LANGUAGES,
  CALL_MAX_AUDIO_BYTES,
  mapGnaniError,
  mapGnaniFailure,
  mapGnaniHttpStatus,
  validateCallAudio,
  validateCallLanguage,
} from "./callAudio";
import { hasEmOrEnDash } from "./copy";

describe("callAudio domain rules", () => {
  it("accepts exactly the formats Gnani takes", () => {
    for (const [mime, ext] of [
      ["audio/wav", "wav"],
      ["audio/mpeg", "mp3"],
      ["audio/ogg", "ogg"],
      ["audio/flac", "flac"],
      ["audio/aac", "aac"],
      ["audio/mp4", "m4a"],
    ] as const) {
      const out = validateCallAudio({ sizeBytes: 1024, mimeType: mime });
      expect(out).toEqual({ ok: true, normalizedMime: mime, extension: ext });
    }
    expect([...CALL_ALLOWED_EXTENSIONS]).toEqual([
      "wav",
      "mp3",
      "ogg",
      "flac",
      "aac",
      "m4a",
    ]);
  });

  it("rejects webm and opus, which Gnani refuses", () => {
    const refused = { ok: false, reason: "unsupported_format", status: 400 };
    expect(
      validateCallAudio({
        sizeBytes: 2048,
        mimeType: "audio/webm;codecs=opus",
        filename: "call.webm",
      }),
    ).toEqual(refused);
    expect(
      validateCallAudio({ sizeBytes: 512, mimeType: "audio/opus" }),
    ).toEqual(refused);
    expect(
      validateCallAudio({
        sizeBytes: 512,
        mimeType: "application/octet-stream",
        filename: "call.opus",
      }),
    ).toEqual(refused);
  });

  it("falls back to extension when MIME is generic octet-stream", () => {
    const m4a = validateCallAudio({
      sizeBytes: 4096,
      mimeType: "application/octet-stream",
      filename: "whatsapp-call.m4a",
    });
    expect(m4a).toEqual({
      ok: true,
      normalizedMime: "audio/mp4",
      extension: "m4a",
    });
  });

  it("rejects empty audio, oversized audio, and unsupported formats", () => {
    const empty = validateCallAudio({
      sizeBytes: 0,
      mimeType: "audio/wav",
      filename: "empty.wav",
    });
    expect(empty).toEqual({ ok: false, reason: "empty", status: 400 });

    const tooLarge = validateCallAudio({
      sizeBytes: CALL_MAX_AUDIO_BYTES + 1,
      mimeType: "audio/wav",
      filename: "big.wav",
    });
    expect(tooLarge).toEqual({ ok: false, reason: "too_large", status: 413 });

    const badMime = validateCallAudio({
      sizeBytes: 1024,
      mimeType: "text/plain",
      filename: "notes.txt",
    });
    expect(badMime).toEqual({
      ok: false,
      reason: "unsupported_format",
      status: 400,
    });
  });

  it("validates Gnani language code allowlist and defaults to indic-auto", () => {
    expect(validateCallLanguage(undefined)).toEqual({
      ok: true,
      languageCode: "indic-auto",
    });
    expect(validateCallLanguage("")).toEqual({
      ok: true,
      languageCode: "indic-auto",
    });
    for (const code of CALL_LANGUAGES) {
      expect(validateCallLanguage(code)).toEqual({
        ok: true,
        languageCode: code,
      });
    }
    expect(validateCallLanguage("or-IN")).toEqual({ ok: false });
    expect(validateCallLanguage("fr-FR")).toEqual({ ok: false });
  });

  it("maps Gnani errors (401, 413, 429, timeout) to Odia and English copy", () => {
    expect(mapGnaniHttpStatus(401)).toBe("unauthorized");
    expect(mapGnaniHttpStatus(413)).toBe("too_long");
    expect(mapGnaniHttpStatus(429)).toBe("rate_limited");
    expect(mapGnaniHttpStatus(504)).toBe("timeout");

    const kinds = [
      "unauthorized",
      "too_long",
      "rate_limited",
      "timeout",
      "unavailable",
      "invalid_audio",
      "other",
    ] as const;

    for (const kind of kinds) {
      const mapped = mapGnaniError(kind);
      expect(mapped.en.length).toBeGreaterThan(0);
      expect(mapped.or).toMatch(/[\u0B00-\u0B7F]/);
      expect(hasEmOrEnDash(`call.error.${kind}`, "en")).toBe(false);
      expect(hasEmOrEnDash(`call.error.${kind}`, "or")).toBe(false);
    }
  });
});

describe("mapGnaniFailure", () => {
  it("reads a too-long clip from Gnani's error type, not the 400 status", () => {
    expect(mapGnaniFailure(400, "MAX_AUDIO_DURATION_EXCEEDED")).toBe(
      "too_long",
    );
    expect(mapGnaniFailure(400, "UNSUPPORTED_AUDIO_FORMAT")).toBe(
      "invalid_audio",
    );
    expect(mapGnaniFailure(400)).toBe("invalid_audio");
    expect(mapGnaniFailure(429)).toBe("rate_limited");
  });
});
