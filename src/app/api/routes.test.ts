import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetRateLimits } from "./_lib/rateLimit";
import { POST as checkPost } from "./check/route";
import { POST as packetPost } from "./packet/route";
import { POST as rescuePost } from "./rescue/route";

describe("API routes (offline, no network)", () => {
  const origKey = process.env.PRUNE_API_KEY;

  beforeEach(() => {
    resetRateLimits();
    delete process.env.PRUNE_API_KEY;
  });

  afterEach(() => {
    if (origKey === undefined) {
      delete process.env.PRUNE_API_KEY;
    } else {
      process.env.PRUNE_API_KEY = origKey;
    }
  });

  it("POST /api/check rejects empty text and classifies pattern matches", async () => {
    const badRes = await checkPost(
      new Request("http://localhost/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "   " }),
      }),
    );
    expect(badRes.status).toBe(400);

    const okRes = await checkPost(
      new Request("http://localhost/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "CBI officer: you are under digital arrest on Skype video call.",
        }),
      }),
    );
    expect(okRes.status).toBe(200);
    const data = (await okRes.json()) as {
      verdict: { kind: string; pattern: string | null };
      modelCalled: boolean;
    };
    expect(data.verdict.kind).toBe("suspicious");
    expect(data.verdict.pattern).toBe("digital_arrest");
    expect(data.modelCalled).toBe(false);
  });

  it("POST /api/check enforces rate limit (429 after 30 requests)", async () => {
    for (let i = 0; i < 30; i++) {
      const res = await checkPost(
        new Request("http://localhost/api/check", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "198.51.100.42",
          },
          body: JSON.stringify({ text: "hello" }),
        }),
      );
      expect(res.status).toBe(200);
    }

    const blocked = await checkPost(
      new Request("http://localhost/api/check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "198.51.100.42",
        },
        body: JSON.stringify({ text: "hello" }),
      }),
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
  });

  it("POST /api/rescue returns golden hour steps and helpline", async () => {
    const res = await rescuePost(
      new Request("http://localhost/api/rescue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang: "en" }),
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      helpline: string;
      steps: unknown[];
    };
    expect(data.helpline).toBe("1930");
    expect(data.steps.length).toBeGreaterThan(0);
  });

  it("POST /api/packet builds complaint packet without network when key is unset", async () => {
    const res = await packetPost(
      new Request("http://localhost/api/packet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          incident: {
            amountRupees: 2500,
            utr: "412345678901",
            bankName: "SBI",
            method: "UPI",
            scammerContact: "9876543210",
          },
          messageText: "Send money now",
        }),
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      raw: { utr: string };
      packet: { summary: string };
    };
    expect(data.raw.utr).toBe("412345678901");
    expect(data.packet.summary).toContain("2500");
  });

  it("POST /api/packet enforces rate limit (429 after 30 requests)", async () => {
    for (let i = 0; i < 30; i++) {
      const res = await packetPost(
        new Request("http://localhost/api/packet", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "198.51.100.77",
          },
          body: JSON.stringify({
            incident: { amountRupees: 100, method: "UPI" },
          }),
        }),
      );
      expect(res.status).toBe(200);
    }

    const blocked = await packetPost(
      new Request("http://localhost/api/packet", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "198.51.100.77",
        },
        body: JSON.stringify({
          incident: { amountRupees: 100, method: "UPI" },
        }),
      }),
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
  });

  it("POST /api/check rejects oversized payloads with 413", async () => {
    const res = await checkPost(
      new Request("http://localhost/api/check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "content-length": "100000",
        },
        body: JSON.stringify({ text: "a".repeat(70_000) }),
      }),
    );
    expect(res.status).toBe(413);
  });
});
