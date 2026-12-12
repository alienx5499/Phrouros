import { describe, expect, it } from "vitest";
import { buildPacket } from "./buildPacket";
import { checkMessage } from "./checkMessage";
import { FakeClock, FakeModelClient, FakePiiShield } from "./fakes";
import { PRUNE_VERIFY_URL } from "./ports";
import { startRescue } from "./startRescue";

describe("checkMessage", () => {
  it("skips model call when pattern engine is already sure", async () => {
    const model = new FakeModelClient({
      opinion: { pattern: "lottery_prize", flags: [] },
      explanationEn: "should not be used",
      explanationOr: null,
      receipt: { receiptId: "r-1", verifyUrl: PRUNE_VERIFY_URL },
    });

    const out = await checkMessage(
      "CBI calling. You are under digital arrest on Skype video call. Do not inform family.",
      model,
    );

    expect(model.calls).toBe(0);
    expect(out.modelCalled).toBe(false);
    expect(out.verdict.kind).toBe("suspicious");
    if (out.verdict.kind === "suspicious") {
      expect(out.verdict.pattern).toBe("digital_arrest");
    }
  });

  it("calls model when patterns are unsure and returns receipt and explanation", async () => {
    const model = new FakeModelClient({
      opinion: {
        pattern: "digital_arrest",
        flags: ["claims_police_or_agency", "stay_on_video_call"],
      },
      explanationEn: "Impersonates TRAI and police to force a video call.",
      explanationOr: "ଟେଲିକମ୍ ଏବଂ ପୋଲିସ୍ ନାମରେ ଭୟ ଦେଖାଉଛି।",
      receipt: { receiptId: "r-unsure-1", verifyUrl: PRUNE_VERIFY_URL },
    });

    const out = await checkMessage(
      "Good afternoon madam. I am calling from Telecom Regulatory Authority. Transferring to Andheri police station on Skype.",
      model,
    );

    expect(model.calls).toBe(1);
    expect(out.modelCalled).toBe(true);
    expect(out.receipt?.receiptId).toBe("r-unsure-1");
    expect(out.modelExplanation?.en).toContain("TRAI");
    expect(out.verdict.kind).toBe("suspicious");
    if (out.verdict.kind === "suspicious") {
      expect(out.verdict.pattern).toBe("digital_arrest");
    }
  });

  it("never-safe rules win even if model returns no_known_pattern", async () => {
    const model = new FakeModelClient({
      opinion: { pattern: null, flags: [] },
      explanationEn: "Looks safe",
      explanationOr: "ସୁରକ୍ଷିତ",
      receipt: { receiptId: "r-ns-1", verifyUrl: PRUNE_VERIFY_URL },
    });

    const out = await checkMessage(
      "Please share your 6 digit OTP right now to complete verification.",
      model,
    );

    expect(out.verdict.kind).toBe("suspicious");
    expect(out.verdict.neverSafeTriggered).toBe(true);
  });

  it("masks UPI IDs, emails, and long numbers before calling modelClient.classify", async () => {
    let seenText = "";
    const capturingModel = {
      classify: async (text: string) => {
        seenText = text;
        return null;
      },
    };

    await checkMessage(
      "Transfer to scammer@okaxis or email help@scam.in with ref 412345678901",
      capturingModel,
    );

    expect(seenText).toBe(
      "Transfer to [UPI_ID] or email [EMAIL] with ref [REDACTED_NUMBER]",
    );
  });
});

describe("startRescue", () => {
  it("computes golden hour stage and elapsed time using Clock", () => {
    const now = new Date("2026-12-08T12:30:00.000Z");
    const paidAt = new Date("2026-12-08T12:00:00.000Z");
    const out = startRescue(paidAt, "en", new FakeClock(now));

    expect(out.elapsedMinutes).toBe(30);
    expect(out.stage).toBe("call_now");
    expect(out.elapsedText).toBe("30 min");
    expect(out.helpline).toBe("1930");
    expect(out.steps).toHaveLength(4);
  });

  it("returns Odia rescue steps when lang is 'or'", () => {
    const now = new Date("2026-12-08T12:30:00.000Z");
    const paidAt = new Date("2026-12-08T12:00:00.000Z");
    const out = startRescue(paidAt, "or", new FakeClock(now));
    expect(out.steps).toHaveLength(4);
    expect(out.steps[0]?.text).toContain("1930");
    expect(out.steps[0]?.text).toMatch(/[\u0B00-\u0B7F]/);
  });
});

describe("buildPacket", () => {
  it("masks sensitive fields through PiiShield and includes receipt footer", async () => {
    const shield = new FakePiiShield();
    const out = await buildPacket(
      {
        incident: {
          amountRupees: 5000,
          paidAt: new Date("2026-12-08T12:00:00.000Z"),
          utr: "412345678901",
          bankName: "SBI",
          method: "UPI",
          scammerContact: "9876543210",
        },
        messageText: "Call 9876543210 now",
        verdict: null,
        receipt: null,
      },
      shield,
    );

    expect(shield.calls).toBeGreaterThan(0);
    expect(out.raw.utr).toBe("412345678901");
    expect(out.deviceMasked.utr).toBe("[REDACTED_NUMBER]");
    expect(out.masked.utr).toBe("[REDACTED_NUMBER]");
    expect(out.masked.scammerContact).toBe("[REDACTED_NUMBER]");
    expect(out.deviceRedactedKinds).toContain("account_or_utr");
    expect(out.packet.fingerprint).toMatch(/^[0-9a-f]{64}$/);
    expect(out.packet.receiptFooter).toContain("fake-pii-receipt-001");
    expect(out.packet.receiptFooter).toContain(PRUNE_VERIFY_URL);
  });

  it("falls back to device masking when the shield fails or times out", async () => {
    const failing = {
      mask: () => Promise.reject(new Error("TimeoutError")),
    };
    const out = await buildPacket(
      {
        incident: {
          amountRupees: 5000,
          paidAt: null,
          utr: "412345678901",
          bankName: "SBI",
          method: "UPI",
          scammerContact: "9876543210",
        },
        messageText: "Call 9876543210 now",
        verdict: null,
        receipt: null,
      },
      failing,
    );
    expect(out.shield).toBe("unavailable");
    expect(out.masked.utr).toBe("[REDACTED_NUMBER]");
    expect(out.packet.summary).not.toContain("9876543210");
  });

  it("masks UPI IDs and emails on device before calling piiShield.mask", async () => {
    let seenShieldInput = "";
    const capturingShield = {
      mask: async (text: string) => {
        seenShieldInput = text;
        return { masked: text, redactedKinds: [], receipt: null };
      },
    };

    const out = await buildPacket(
      {
        incident: {
          amountRupees: 2500,
          paidAt: null,
          utr: "412345678901",
          bankName: "SBI",
          method: "UPI",
          scammerContact: "98xxxxxx@ybl",
        },
        messageText: "Write to fraud@example.com or pay 98xxxxxx@ybl",
        verdict: null,
        receipt: null,
      },
      capturingShield,
    );

    expect(seenShieldInput).toContain("CONTACT: [UPI_ID]");
    expect(seenShieldInput).toContain(
      "MESSAGE: Write to [EMAIL] or pay [UPI_ID]",
    );
    expect(seenShieldInput).not.toContain("98xxxxxx@ybl");
    expect(seenShieldInput).not.toContain("fraud@example.com");
    expect(out.deviceMasked.scammerContact).toBe("[UPI_ID]");
    expect(out.deviceRedactedKinds).toContain("upi_id");
    expect(out.deviceRedactedKinds).toContain("email");
  });
});
