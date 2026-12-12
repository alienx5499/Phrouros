import { describe, expect, it } from "vitest";
import {
  GNANI_BASE_URL,
  GNANI_MODEL,
  GNANI_TIMEOUT_MS,
  GnaniClientError,
  GnaniSpeechToText,
} from "./index";

describe("GnaniSpeechToText adapter (offline, fake fetch)", () => {
  it("posts multipart audio_file, model, and language_code with X-API-Key-ID", async () => {
    let seenUrl = "";
    let seenMethod = "";
    let seenKey = "";
    let seenModel = "";
    let seenLang = "";
    let seenFileName = "";
    let seenSignal: AbortSignal | null | undefined;

    const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      seenUrl = String(input);
      seenMethod = init?.method ?? "";
      const headers = init?.headers as Record<string, string>;
      seenKey = headers["X-API-Key-ID"] ?? "";
      seenSignal = init?.signal;

      const form = init?.body as FormData;
      seenModel = String(form.get("model") ?? "");
      seenLang = String(form.get("language_code") ?? "");
      const file = form.get("audio_file") as File | null;
      seenFileName = file?.name ?? "";

      return new Response(
        JSON.stringify({
          success: true,
          request_id: "req-123",
          transcript: "Your KYC will expire today.",
          detected_language_code: "en-IN",
          processing_time: 1.1,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as typeof fetch;

    const client = new GnaniSpeechToText({
      apiKey: "test-gnani-key",
      fetchImpl: fakeFetch,
    });

    const out = await client.transcribe(
      new Uint8Array([1, 2, 3, 4]),
      "audio/wav",
    );

    expect(seenUrl).toBe(`${GNANI_BASE_URL}/stt/v3`);
    expect(seenMethod).toBe("POST");
    expect(seenKey).toBe("test-gnani-key");
    expect(seenModel).toBe(GNANI_MODEL);
    expect(seenLang).toBe("indic-auto");
    expect(seenFileName).toBe("recording.wav");
    expect(seenSignal).toBeDefined();
    expect(GNANI_TIMEOUT_MS).toBe(15_000);
    expect(out).toEqual({
      transcript: "Your KYC will expire today.",
      language: "en-IN",
    });
  });

  it("maps 401, 413, and 429 responses to typed GnaniClientError", async () => {
    for (const [status, expectedKind] of [
      [401, "unauthorized"],
      [413, "too_long"],
      [429, "rate_limited"],
    ] as const) {
      const fakeFetch = (async () =>
        new Response(JSON.stringify({ detail: "error" }), {
          status,
        })) as typeof fetch;

      const client = new GnaniSpeechToText({
        apiKey: "test-key",
        fetchImpl: fakeFetch,
      });

      await expect(
        client.transcribe(new Uint8Array([1, 2]), "audio/wav"),
      ).rejects.toMatchObject({
        name: "GnaniClientError",
        kind: expectedKind,
      });
    }
  });

  it("converts DOMException timeout into a plain GnaniClientError with writable message", async () => {
    const fakeFetch = (async () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    }) as typeof fetch;

    const client = new GnaniSpeechToText({
      apiKey: "test-key",
      fetchImpl: fakeFetch,
    });

    let caught: unknown;
    try {
      await client.transcribe(new Uint8Array([1, 2]), "audio/wav");
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(GnaniClientError);
    expect(caught).toBeInstanceOf(Error);
    expect((caught as GnaniClientError).kind).toBe("timeout");
    // Verify message is writable (not a getter-only DOMException) so Next's logger cannot crash.
    (caught as Error).message = "mutated";
    expect((caught as Error).message).toBe("mutated");
  });
});
