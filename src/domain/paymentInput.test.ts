import { describe, expect, it } from "vitest";
import {
  checkAmount,
  checkComplaint,
  checkContact,
  checkReference,
  MAX_AMOUNT_RUPEES,
} from "./paymentInput";

describe("checkReference", () => {
  it("UPI and IMPS take exactly 12 digits", () => {
    expect(checkReference("412345678901", "UPI")).toEqual({
      ok: true,
      value: "412345678901",
    });
    expect(checkReference("  412345678901 ", "IMPS").ok).toBe(true);
    expect(checkReference("41234567890", "UPI")).toEqual({
      ok: false,
      error: "utr.upi",
    });
    expect(checkReference("4123456789012", "UPI").ok).toBe(false);
    expect(checkReference("4123 45678901", "UPI").ok).toBe(false);
    expect(checkReference("41234567890A", "IMPS").ok).toBe(false);
  });

  it("NEFT takes 16 letters or digits, RTGS 22", () => {
    expect(checkReference("sbinn26015123456", "NEFT")).toEqual({
      ok: true,
      value: "SBINN26015123456",
    });
    expect(checkReference("SBINN2601512345", "NEFT")).toEqual({
      ok: false,
      error: "utr.neft",
    });
    expect(checkReference("SBINR52026120900012345", "RTGS").ok).toBe(true);
    expect(checkReference("SBINN26015123456", "RTGS")).toEqual({
      ok: false,
      error: "utr.rtgs",
    });
  });

  it("rejects internal spaces and symbols for every method", () => {
    for (const m of ["UPI", "NEFT", "IMPS", "RTGS", "Card", "Other"] as const) {
      expect(checkReference("ABC AB", m).ok, m).toBe(false);
      expect(checkReference("ABCD-123456", m).ok, m).toBe(false);
    }
  });

  it("allows an empty reference (not known yet)", () => {
    expect(checkReference("   ", "UPI")).toEqual({ ok: true, value: null });
  });
});

describe("checkAmount", () => {
  it("accepts digits with grouping commas", () => {
    expect(checkAmount("25,000")).toEqual({ ok: true, value: 25000 });
    expect(checkAmount("1,00,000")).toEqual({ ok: true, value: 100000 });
    expect(checkAmount("500")).toEqual({ ok: true, value: 500 });
  });

  it("rejects zero, negatives, decimals, letters, stray commas and huge sums", () => {
    for (const bad of [
      "0",
      "-50",
      "12.50",
      "5k",
      ",500",
      "500,",
      "1,,000",
      "1 000",
    ]) {
      expect(checkAmount(bad).ok, bad).toBe(false);
    }
    expect(checkAmount(String(MAX_AMOUNT_RUPEES)).ok).toBe(true);
    expect(checkAmount(String(MAX_AMOUNT_RUPEES + 1)).ok).toBe(false);
  });
});

describe("checkContact", () => {
  it("normalises Indian mobiles with +91 or 0", () => {
    expect(checkContact("9876543210")).toEqual({
      ok: true,
      value: "9876543210",
    });
    expect(checkContact("+91 9876543210")).toEqual({
      ok: true,
      value: "9876543210",
    });
    expect(checkContact("+919876543210")).toEqual({
      ok: true,
      value: "9876543210",
    });
    expect(checkContact("09876543210")).toEqual({
      ok: true,
      value: "9876543210",
    });
  });

  it("accepts 9 to 18 digit account numbers and UPI IDs", () => {
    expect(checkContact("123456789").ok).toBe(true);
    expect(checkContact("123456789012345678").ok).toBe(true);
    expect(checkContact("fraud.desk@ybl")).toEqual({
      ok: true,
      value: "fraud.desk@ybl",
    });
  });

  it("rejects short numbers, symbols and broken UPI IDs", () => {
    for (const bad of [
      "12345",
      "1234567890123456789",
      "98765 43210",
      "abc",
      "a@",
      "@ybl",
      "x y@ybl",
    ]) {
      expect(checkContact(bad).ok, bad).toBe(false);
    }
  });
});

describe("checkComplaint", () => {
  it("collects one error per bad field", () => {
    const out = checkComplaint({
      amount: "-50",
      method: "UPI",
      utr: "ABC AB",
      scammerContact: "12345",
    });
    expect(out.value).toBeNull();
    expect(out.errors).toEqual({
      amount: "amount",
      utr: "utr.upi",
      scammerContact: "contact",
    });
  });

  it("returns clean values when all fields pass", () => {
    const out = checkComplaint({
      amount: "25,000",
      method: "UPI",
      utr: "412345678901",
      scammerContact: "+91 9876543210",
    });
    expect(out.value).toEqual({
      amountRupees: 25000,
      utr: "412345678901",
      scammerContact: "9876543210",
    });
  });
});
