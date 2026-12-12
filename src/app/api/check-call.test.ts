import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimits } from "./_lib/rateLimit";
import { POST as checkCallPost } from "./check-call/route";

describe("POST /api/check-call (offline, no real network)", () => {
  const origGnaniKey = process.env.GNANI_API_KEY;
  const origPruneKey = process.env.PRUNE_API_KEY;
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    resetRateLimits();
    delete process.env.GNANI_API_KEY;
    delete process.env.PRUNE_API_KEY;
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
    if (origGnaniKey === undefined) {
      delete process.env.GNANI_API_KEY;
    } else {
      process.env.GNANI_API_KEY = origGnaniKey;
    }
    if (origPruneKey === undefined) {
      delete process.env.PRUNE_API_KEY;
    } else {
      process.env.PRUNE_API_KEY = origPruneKey;
    }
    vi.restoreAllMocks();
  });

  it("returns 503 when GNANI_API_KEY is empty", async () => {
    const form = new FormData();
    form.append(
      "audio",
      new Blob([new Uint8Array([1, 2, 3])], { type: "audio/wav" }),
      "clip.wav",
    );

    const res = await checkCallPost(
      new Request("http://localhost/api/check-call", {
        method: "POST",
        body: form,
      }),
    );

    expect(res.status).toBe(503);
    const body = (await res.json()) as { error: string; errorOr: string };
    expect(body.error.toLowerCase()).toContain("voice check not configured");
    expect(body.errorOr).toMatch(/[\u0B00-\u0B7F]/);
  });

  it("rejects empty audio, unsupported formats, and invalid language codes", async () => {
    process.env.GNANI_API_KEY = "test-key";

    const emptyForm = new FormData();
    emptyForm.append(
      "audio",
      new Blob([new Uint8Array([])], { type: "audio/wav" }),
      "empty.wav",
    );
    const emptyRes = await checkCallPost(
      new Request("http://localhost/api/check-call", {
        method: "POST",
        body: emptyForm,
      }),
    );
    expect(emptyRes.status).toBe(400);

    const badMimeForm = new FormData();
    badMimeForm.append(
      "audio",
      new Blob(["hello"], { type: "text/plain" }),
      "note.txt",
    );
    const badMimeRes = await checkCallPost(
      new Request("http://localhost/api/check-call", {
        method: "POST",
        body: badMimeForm,
      }),
    );
    expect(badMimeRes.status).toBe(400);

    // Gnani refuses webm/opus; the browser must convert them to WAV first.
    const webmForm = new FormData();
    webmForm.append(
      "audio",
      new Blob([new Uint8Array([1, 2])], { type: "audio/webm;codecs=opus" }),
      "call.webm",
    );
    const webmRes = await checkCallPost(
      new Request("http://localhost/api/check-call", {
        method: "POST",
        body: webmForm,
      }),
    );
    expect(webmRes.status).toBe(400);

    const badLangForm = new FormData();
    badLangForm.append(
      "audio",
      new Blob([new Uint8Array([1, 2])], { type: "audio/wav" }),
      "clip.wav",
    );
    badLangForm.append("languageCode", "or-IN");
    const badLangRes = await checkCallPost(
      new Request("http://localhost/api/check-call", {
        method: "POST",
        body: badLangForm,
      }),
    );
    expect(badLangRes.status).toBe(400);
  });

  it("transcribes via Gnani, masks numbers, and returns checkMessage verdict", async () => {
    process.env.GNANI_API_KEY = "test-key";
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          success: true,
          request_id: "req-1",
          transcript:
            "CBI officer calling. Call 9876543210, you are under digital arrest on Skype.",
          detected_language_code: "en-IN",
          processing_time: 0.9,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )) as typeof fetch;

    const form = new FormData();
    form.append(
      "audio",
      new Blob([new Uint8Array([1, 2, 3, 4])], { type: "audio/wav" }),
      "call.wav",
    );

    const res = await checkCallPost(
      new Request("http://localhost/api/check-call", {
        method: "POST",
        body: form,
      }),
    );

    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      transcript: string;
      language: string;
      verdict: { kind: string; pattern: string | null };
    };
    expect(data.language).toBe("en-IN");
    expect(data.transcript).toContain("[REDACTED_NUMBER]");
    expect(data.transcript).not.toContain("9876543210");
    expect(data.verdict.kind).toBe("suspicious");
    expect(data.verdict.pattern).toBe("digital_arrest");
  });

  it("enforces rate limit (429 after 30 requests) with Retry-After", async () => {
    for (let i = 0; i < 30; i++) {
      const res = await checkCallPost(
        new Request("http://localhost/api/check-call", {
          method: "POST",
          headers: { "x-forwarded-for": "198.51.100.88" },
        }),
      );
      expect(res.status).toBe(503);
    }

    const blocked = await checkCallPost(
      new Request("http://localhost/api/check-call", {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.88" },
      }),
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
  });
});
