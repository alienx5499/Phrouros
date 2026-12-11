import { describe, expect, it } from "vitest";
import { canonicalJson, computePacketFingerprint } from "./packetHash";

describe("canonicalJson", () => {
  it("produces identical JSON regardless of object key order", () => {
    const a = { b: 1, a: { y: 2, x: [3, { d: 4, c: 5 }] } };
    const b = { a: { x: [3, { c: 5, d: 4 }], y: 2 }, b: 1 };
    expect(canonicalJson(a)).toBe(canonicalJson(b));
  });
});

describe("computePacketFingerprint", () => {
  it("returns a 64-char hex SHA-256 and changes on a one-character edit", async () => {
    const base = {
      category: "Financial Fraud",
      subCategory: "UPI fraud",
      summary: "I paid rupees 5000 via UPI",
      transactions: [
        {
          amount: "5000",
          time: "2026-12-08T10:00:00.000Z",
          reference: "[REDACTED_NUMBER]",
          bankName: "SBI",
          method: "UPI" as const,
        },
      ],
      suspectIds: ["[REDACTED_PHONE]"],
      evidenceChecklist: ["Screenshot"],
      receiptFooter:
        "Prune receipt: r-1 | Verify: https://www.withprune.com/verify",
    };

    const fp1 = await computePacketFingerprint(base);
    expect(fp1).toMatch(/^[0-9a-f]{64}$/);

    const edited = { ...base, summary: "I paid rupees 5001 via UPI" };
    const fp2 = await computePacketFingerprint(edited);
    expect(fp2).toMatch(/^[0-9a-f]{64}$/);
    expect(fp2).not.toBe(fp1);
  });
});
