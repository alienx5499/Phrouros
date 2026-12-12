import { describe, expect, it } from "vitest";
import { PRUNE_VERIFY_URL } from "@/application/ports";
import {
  extractReceipt,
  extractResponseText,
  PruneModelClient,
  PrunePiiShield,
  parseClassificationResponse,
} from "./prune";
import fixture from "./prune.fixture.json";

describe("Prune adapter (offline fixture)", () => {
  it("extracts Gemini candidate text and signed receipt id from live fixture", () => {
    const text = extractResponseText(fixture);
    expect(text).toContain("digital_arrest");

    const receipt = extractReceipt(fixture);
    expect(receipt).toEqual({
      receiptId: "c1e00597-b369-43df-b299-f4b197cf2e9b",
      verifyUrl: PRUNE_VERIFY_URL,
      verified: null,
    });
  });

  it("parses classification JSON and filters unknown flags", () => {
    const parsed = parseClassificationResponse(fixture);
    expect(parsed).not.toBeNull();
    expect(parsed?.opinion.pattern).toBe("digital_arrest");
    expect(parsed?.opinion.flags).toEqual([
      "claims_police_or_agency",
      "stay_on_video_call",
      "demands_secrecy",
    ]);
    expect(parsed?.explanationEn).toContain("telecom");
    expect(parsed?.explanationOr).toContain("ଟେଲିକମ୍");
    expect(parsed?.receipt?.receiptId).toBe(
      "c1e00597-b369-43df-b299-f4b197cf2e9b",
    );
  });

  it("drops model scam verdict when quoted evidence is missing or not in source text", () => {
    const noEvidenceBody = {
      choices: [
        {
          message: {
            content: JSON.stringify({
              pattern: "kyc_bank_block",
              flags: ["kyc_or_account_block_threat"],
              evidence: ["nonexistent phrase"],
              explanation_en: "Fake alert",
              explanation_or: "ନକଲି",
            }),
          },
        },
      ],
    };
    const dropped = parseClassificationResponse(
      noEvidenceBody,
      "Your SBI account balance is Rs 12000.",
    );
    expect(dropped?.opinion.pattern).toBeNull();
    expect(dropped?.opinion.flags).toEqual([]);

    const validEvidenceBody = {
      choices: [
        {
          message: {
            content: JSON.stringify({
              pattern: "kyc_bank_block",
              flags: ["kyc_or_account_block_threat"],
              evidence: ["account will be blocked"],
              explanation_en: "Threatens block",
              explanation_or: "ଧମକ",
            }),
          },
        },
      ],
    };
    const kept = parseClassificationResponse(
      validEvidenceBody,
      "Your account will be blocked today, update KYC.",
    );
    expect(kept?.opinion.pattern).toBe("kyc_bank_block");
    expect(kept?.opinion.flags).toEqual(["kyc_or_account_block_threat"]);
  });

  it("sends Authorization Bearer and stable X-Prune-Template-Id in PruneModelClient", async () => {
    let seenAuth = "";
    let seenUrl = "";
    let seenTemplateId = "";
    const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      seenUrl = String(input);
      const headers = init?.headers as Record<string, string>;
      seenAuth = headers.Authorization ?? "";
      seenTemplateId = headers["X-Prune-Template-Id"] ?? "";
      return new Response(
        JSON.stringify({
          ...fixture,
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      pattern: "digital_arrest",
                      flags: ["claims_police_or_agency"],
                      evidence: ["TRAI call"],
                      explanation_en: "Fake TRAI call",
                      explanation_or: "ନକଲି କଲ",
                    }),
                  },
                ],
              },
            },
          ],
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    }) as typeof fetch;

    const client = new PruneModelClient({
      apiKey: "prune_test_key",
      fetchImpl: fakeFetch,
    });
    const result = await client.classify("Suspicious TRAI call");

    expect(seenUrl).toBe("https://api.withprune.com/v1/chat/completions");
    expect(seenAuth).toBe("Bearer prune_test_key");
    expect(seenTemplateId).toBe("scam-check");
    expect(result?.opinion.pattern).toBe("digital_arrest");
  });

  it("enables PII shield headers, stable template id, and masks remaining 10-18 digit numbers", async () => {
    let seenHeaders: Record<string, string> = {};
    const fakeFetch = (async (
      _input: RequestInfo | URL,
      init?: RequestInit,
    ) => {
      seenHeaders = init?.headers as Record<string, string>;
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: "UTR: 412345678901\nCONTACT: [REDACTED_PHONE]",
                  },
                ],
              },
            },
          ],
          prune_metadata: {
            receipt_request_id: "r-pii-1",
            vault_guard: { redacted: ["phone"] },
          },
        }),
        { status: 200 },
      );
    }) as typeof fetch;

    const shield = new PrunePiiShield({
      apiKey: "prune_test_key",
      fetchImpl: fakeFetch,
    });
    const out = await shield.mask("UTR: 412345678901\nCONTACT: 9876543210");

    expect(seenHeaders["X-Prune-Pii"]).toBe("tokenize");
    expect(seenHeaders["X-Prune-Cache"]).toBe("off");
    expect(seenHeaders["X-Prune-Template-Id"]).toBe("pii-shield");
    expect(out.masked).toContain("[REDACTED_NUMBER]");
    expect(out.masked).toContain("[REDACTED_PHONE]");
    expect(out.redactedKinds).toContain("phone");
    expect(out.receipt?.receiptId).toBe("r-pii-1");
  });

  it("strips the Prune canary so the first echoed line still parses", () => {
    const text = extractResponseText({
      candidates: [
        {
          content: {
            parts: [
              { text: "\u2060prune_canary_02333ea5\u2060UTR: X\nBANK: SBI" },
            ],
          },
        },
      ],
    });
    expect(text.startsWith("UTR: X")).toBe(true);
  });

  it("turns a timeout into a plain Error the route can log", async () => {
    const shield = new PrunePiiShield({
      apiKey: "prune_test",
      fetchImpl: () =>
        Promise.reject(new DOMException("aborted", "TimeoutError")),
    });
    const err = await shield.mask("x").catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect(err).not.toBeInstanceOf(DOMException);
    expect((err as Error).message).toContain("TimeoutError");
  });
});
