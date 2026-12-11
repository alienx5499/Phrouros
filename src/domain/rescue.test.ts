import { describe, expect, it } from "vitest";
import { buildComplaintPacket, formatElapsed, goldenHour } from "./rescue";

describe("goldenHour", () => {
  it("returns call_now within the first 60 minutes", () => {
    const now = new Date("2026-12-08T12:30:00Z");
    const paidAt = new Date("2026-12-08T11:45:00Z");
    const result = goldenHour(paidAt, now);
    expect(result.elapsedMinutes).toBe(45);
    expect(result.stage).toBe("call_now");
  });

  it("returns still_worth_reporting between 61 minutes and 24 hours", () => {
    const now = new Date("2026-12-08T18:00:00Z");
    const paidAt = new Date("2026-12-08T12:00:00Z");
    const result = goldenHour(paidAt, now);
    expect(result.elapsedMinutes).toBe(360);
    expect(result.stage).toBe("still_worth_reporting");
  });

  it("returns report_anyway after 24 hours and handles null safely", () => {
    const now = new Date("2026-12-08T18:00:00Z");
    const oldPaidAt = new Date("2026-12-06T12:00:00Z");
    expect(goldenHour(oldPaidAt, now).stage).toBe("report_anyway");
    expect(goldenHour(null, now)).toEqual({
      elapsedMinutes: null,
      stage: "call_now",
    });
  });

  it("formats elapsed time cleanly without em or en dashes", () => {
    expect(formatElapsed(45, "en")).toBe("45 min");
    expect(formatElapsed(90, "en")).toBe("1 hr 30 min");
    expect(formatElapsed(null, "or")).toBe("--");
  });
});

describe("buildComplaintPacket", () => {
  it("builds a complete NCRP packet with Prune receipt footer", () => {
    const packet = buildComplaintPacket(
      {
        amountRupees: 25000,
        paidAt: new Date("2026-12-08T10:00:00.000Z"),
        utr: "434219881234",
        bankName: "State Bank of India",
        method: "UPI",
        scammerContact: "+919876543210",
      },
      "You are under digital arrest. Transfer Rs 25000.",
      {
        kind: "suspicious",
        pattern: "digital_arrest",
        flags: [],
        confident: true,
        neverSafeTriggered: false,
      },
      {
        receiptId: "rcpt_12345",
        verifyUrl: "https://www.withprune.com/verify",
      },
    );

    expect(packet.category).toBe("Financial Fraud");
    expect(packet.subCategory).toContain("police or government officials");
    expect(packet.summary).toContain("25000");
    expect(packet.summary).toContain("434219881234");
    expect(packet.summary).toContain("State Bank of India");
    expect(packet.receiptFooter).toContain("rcpt_12345");
    expect(packet.receiptFooter).toContain("https://www.withprune.com/verify");
  });
});
