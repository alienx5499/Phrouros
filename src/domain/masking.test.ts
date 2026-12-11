import { describe, expect, it } from "vitest";
import {
  buildMaskAttribution,
  DEVICE_REDACTED_EMAIL,
  DEVICE_REDACTED_NUMBER,
  DEVICE_REDACTED_UPI_ID,
  maskDeviceSensitive,
  maskDeviceSensitiveFields,
} from "./masking";

describe("maskDeviceSensitive", () => {
  it("masks 10 to 18 digit account, UTR, or card numbers before leaving device", () => {
    const input = "UTR 412345678901 and card 1234567890123456 sent";
    const out = maskDeviceSensitive(input);
    expect(out.masked).toBe(
      `UTR ${DEVICE_REDACTED_NUMBER} and card ${DEVICE_REDACTED_NUMBER} sent`,
    );
    expect(out.spans).toHaveLength(2);
    expect(out.spans[0]).toEqual({
      kind: "account_or_utr",
      original: "412345678901",
      replacement: DEVICE_REDACTED_NUMBER,
      source: "device",
    });
    expect(out.spans[1]?.original).toBe("1234567890123456");
  });

  it("does not mask shorter numbers or 19+ digit numbers", () => {
    const input = "Call 1930 or pin 123456 or long 1234567890123456789";
    const out = maskDeviceSensitive(input);
    expect(out.masked).toBe(input);
    expect(out.spans).toHaveLength(0);
  });

  it("masks UPI IDs (NPCI VPA handle@psp) with [UPI_ID]", () => {
    const input =
      "Pay Rs 5000 to name@okaxis or 98xxxxxx@ybl or a.b-c_1@oksbi.";
    const out = maskDeviceSensitive(input);
    expect(out.masked).toBe(
      `Pay Rs 5000 to ${DEVICE_REDACTED_UPI_ID} or ${DEVICE_REDACTED_UPI_ID} or ${DEVICE_REDACTED_UPI_ID}.`,
    );
    expect(out.spans).toHaveLength(3);
    expect(out.spans[0]).toEqual({
      kind: "upi_id",
      original: "name@okaxis",
      replacement: DEVICE_REDACTED_UPI_ID,
      source: "device",
    });
  });

  it("masks 10-digit phone-based UPI IDs as [UPI_ID] rather than [REDACTED_NUMBER]@psp", () => {
    const input = "Send to 9876543210@ybl now";
    const out = maskDeviceSensitive(input);
    expect(out.masked).toBe(`Send to ${DEVICE_REDACTED_UPI_ID} now`);
    expect(out.spans).toHaveLength(1);
    expect(out.spans[0]?.kind).toBe("upi_id");
  });

  it("masks email addresses with [EMAIL] and does not confuse them with UPI IDs", () => {
    const input =
      "Write to help.desk+1@example.co.in or 9876543210@gmail.com for refund";
    const out = maskDeviceSensitive(input);
    expect(out.masked).toBe(
      `Write to ${DEVICE_REDACTED_EMAIL} or ${DEVICE_REDACTED_EMAIL} for refund`,
    );
    expect(out.spans).toHaveLength(2);
    expect(out.spans[0]?.kind).toBe("email");
    expect(out.spans[1]?.kind).toBe("email");
  });

  it("masks UPI IDs and emails inside Odia sentences without touching ordinary @ words in Odia text", () => {
    const upiSentence =
      "ଦୟାକରି ramesh.das@okaxis ରେ ୫୦୦୦ ଟଙ୍କା ପଠାନ୍ତୁ ଏବଂ support@bank.in ରେ ମେଲ୍ କରନ୍ତୁ।";
    const out = maskDeviceSensitive(upiSentence);
    expect(out.masked).toBe(
      `ଦୟାକରି ${DEVICE_REDACTED_UPI_ID} ରେ ୫୦୦୦ ଟଙ୍କା ପଠାନ୍ତୁ ଏବଂ ${DEVICE_REDACTED_EMAIL} ରେ ମେଲ୍ କରନ୍ତୁ।`,
    );

    const ordinaryAt =
      "ଆଜି @୫୦୦ ଟଙ୍କା କିମ୍ବା ଶ୍ୟାମ@ବ୍ୟାଙ୍କ ଏବଂ a@b କିମ୍ବା word@1234 ସାଧାରଣ ପାଠ୍ୟ ଅଟେ।";
    const ordinaryOut = maskDeviceSensitive(ordinaryAt);
    expect(ordinaryOut.masked).toBe(ordinaryAt);
    expect(ordinaryOut.spans).toHaveLength(0);
  });
});

describe("buildMaskAttribution", () => {
  it("labels device-masked spans separately from Prune shield spans and never claims Prune masked device spans", () => {
    const raw = "UTR 412345678901, phone +919876543210";
    const deviceOut = maskDeviceSensitive(raw);
    const serverMasked = `UTR ${DEVICE_REDACTED_NUMBER}, phone [REDACTED_PHONE]`;

    const spans = buildMaskAttribution(raw, deviceOut.masked, serverMasked, [
      "phone",
    ]);

    const deviceSpan = spans.find((s) => s.source === "device");
    const pruneSpan = spans.find((s) => s.source === "prune");
    expect(deviceSpan).toBeDefined();
    expect(deviceSpan?.text).toBe(DEVICE_REDACTED_NUMBER);
    expect(pruneSpan).toBeDefined();
    expect(pruneSpan?.text).toBe("[REDACTED_PHONE]");
  });

  it("does not label anything as masked by Prune when Prune did not mask", () => {
    const raw = "UTR 412345678901, phone 9876543210";
    const deviceOut = maskDeviceSensitive(raw);
    // Suppose Prune was not called or did not mask
    const spans = buildMaskAttribution(
      raw,
      deviceOut.masked,
      deviceOut.masked,
      [],
    );
    expect(spans.some((s) => s.source === "prune")).toBe(false);
    expect(spans.some((s) => s.source === "device")).toBe(true);
  });

  it("attributes [UPI_ID] and [EMAIL] to device when masked on device", () => {
    const raw = "Pay scammer@okaxis or mail scam@evil.com, phone +919876543210";
    const deviceOut = maskDeviceSensitive(raw);
    const serverMasked = `Pay ${DEVICE_REDACTED_UPI_ID} or mail ${DEVICE_REDACTED_EMAIL}, phone [REDACTED_PHONE]`;

    const spans = buildMaskAttribution(raw, deviceOut.masked, serverMasked, [
      "phone",
    ]);

    expect(
      spans.filter((s) => s.source === "device").map((s) => s.text),
    ).toEqual([DEVICE_REDACTED_UPI_ID, DEVICE_REDACTED_EMAIL]);
    expect(
      spans.filter((s) => s.source === "prune").map((s) => s.text),
    ).toEqual(["[REDACTED_PHONE]"]);
  });
});

describe("maskDeviceSensitiveFields", () => {
  it("masks non-empty fields, preserves null and empty strings, and deduplicates kinds", () => {
    const out = maskDeviceSensitiveFields({
      utr: "412345678901",
      bankName: null,
      scammerContact: "scammer@okaxis",
      messageText: "Pay 412345678901 or mail scam@evil.com",
    });

    expect(out.masked).toEqual({
      utr: DEVICE_REDACTED_NUMBER,
      bankName: null,
      scammerContact: DEVICE_REDACTED_UPI_ID,
      messageText: `Pay ${DEVICE_REDACTED_NUMBER} or mail ${DEVICE_REDACTED_EMAIL}`,
    });
    expect(out.kinds).toEqual(["account_or_utr", "upi_id", "email"]);
  });

  it("preserves empty string fields without adding kinds", () => {
    const out = maskDeviceSensitiveFields({
      utr: "",
      bankName: "SBI",
      scammerContact: null,
      messageText: "",
    });

    expect(out.masked).toEqual({
      utr: "",
      bankName: "SBI",
      scammerContact: null,
      messageText: "",
    });
    expect(out.kinds).toEqual([]);
  });
});
