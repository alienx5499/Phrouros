import { describe, expect, it } from "vitest";
import {
  CALL_ACCEPT,
  callFailure,
  countdown,
  fileProblem,
  languageName,
} from "./callCheck";

describe("countdown", () => {
  it("counts 30 s down and stops just before the server limit", () => {
    expect(countdown(0)).toEqual({ left: 30, done: false });
    expect(countdown(1)).toEqual({ left: 30, done: false });
    expect(countdown(1000)).toEqual({ left: 29, done: false });
    expect(countdown(29_000)).toEqual({ left: 1, done: false });
    expect(countdown(29_500)).toEqual({ left: 1, done: true });
    expect(countdown(31_000)).toEqual({ left: 0, done: true });
  });
});

describe("fileProblem", () => {
  it("accepts the formats the server takes", () => {
    expect(fileProblem({ name: "a.mp3", type: "audio/mpeg", size: 10 })).toBe(
      null,
    );
    expect(fileProblem({ name: "a.m4a", type: "audio/x-m4a", size: 10 })).toBe(
      null,
    );
  });

  it("sends webm, opus and unknown types to the WAV converter", () => {
    expect(fileProblem({ name: "a.opus", type: "", size: 10 })).toBe("convert");
    expect(
      fileProblem({ name: "a.webm", type: "audio/webm;codecs=opus", size: 10 }),
    ).toBe("convert");
    expect(fileProblem({ name: "a.txt", type: "text/plain", size: 5 })).toBe(
      "convert",
    );
  });

  it("names empty and too large files", () => {
    expect(fileProblem({ name: "a.wav", type: "audio/wav", size: 0 })).toBe(
      "call.error.invalid_audio",
    );
    expect(
      fileProblem({ name: "a.wav", type: "audio/wav", size: 11 * 1024 * 1024 }),
    ).toBe("call.error.too_long");
  });

  it("lists every allowed extension plus the converted ones in the picker", () => {
    expect(CALL_ACCEPT).toContain("audio/*");
    expect(CALL_ACCEPT).toContain(".m4a");
    expect(CALL_ACCEPT).toContain(".webm");
    expect(CALL_ACCEPT).toContain(".opus");
  });
});

describe("callFailure", () => {
  it("marks 503 as voice check unavailable", () => {
    expect(callFailure(503, { error: "x", errorOr: "y" })).toBe("unavailable");
  });

  it("shows server copy when it has both languages", () => {
    expect(callFailure(400, { error: "Bad clip", errorOr: "ଖରାପ" })).toEqual({
      en: "Bad clip",
      or: "ଖରାପ",
    });
  });

  it("uses Odia copy for English only and empty answers", () => {
    const busy = callFailure(429, { error: "Too many requests." });
    expect(busy).not.toBe("unavailable");
    expect((busy as { or: string }).or).toMatch(/[଀-୿]/);
    const big = callFailure(413, { error: "Request payload too large." });
    expect((big as { en: string }).en).toContain("30 seconds");
    const other = callFailure(502, null);
    expect((other as { en: string }).en).toContain("Could not transcribe");
  });
});

describe("languageName", () => {
  it("names known languages and keeps unknown codes", () => {
    expect(languageName("hi-IN", "en")).toBe("Hindi");
    expect(languageName("bn-IN", "or")).toBe("ବଙ୍ଗଳା");
    expect(languageName("ta-IN", "en")).toBe("ta-IN");
  });
});
