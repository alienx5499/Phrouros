import { describe, expect, it } from "vitest";
import { checkCallRecording } from "./checkCallRecording";
import { FakeModelClient, FakeSpeechToText } from "./fakes";
import { PRUNE_VERIFY_URL } from "./ports";

describe("checkCallRecording", () => {
  it("transcribes audio, masks sensitive numbers, and runs checkMessage", async () => {
    const stt = new FakeSpeechToText({
      transcript:
        "Hello, I am calling from CBI. Call 9876543210 or pay to scam@okaxis, you are under digital arrest on Skype.",
      language: "en-IN",
    });
    const model = new FakeModelClient({
      opinion: { pattern: null, flags: [] },
      explanationEn: "should not be called for local pattern match",
      explanationOr: null,
      receipt: null,
    });

    const out = await checkCallRecording(
      new Uint8Array([1, 2, 3, 4]),
      "audio/wav",
      stt,
      model,
      "en-IN",
    );

    expect(stt.calls).toBe(1);
    expect(stt.lastMime).toBe("audio/wav");
    expect(stt.lastLanguage).toBe("en-IN");
    expect(out.language).toBe("en-IN");
    expect(out.transcript).toContain("[REDACTED_NUMBER]");
    expect(out.transcript).toContain("[UPI_ID]");
    expect(out.transcript).not.toContain("9876543210");
    expect(out.transcript).not.toContain("scam@okaxis");
    expect(out.verdict.kind).toBe("suspicious");
    if (out.verdict.kind === "suspicious") {
      expect(out.verdict.pattern).toBe("digital_arrest");
    }
    expect(out.modelCalled).toBe(false);
  });

  it("passes masked transcript to modelClient when local patterns are unsure", async () => {
    let seenByModel = "";
    const stt = new FakeSpeechToText({
      transcript:
        "Good morning, transfer to account 123456789012 from Telecom Regulatory Authority on video call.",
      language: "hi-IN",
    });
    const model = {
      classify: async (text: string) => {
        seenByModel = text;
        return {
          opinion: {
            pattern: "digital_arrest" as const,
            flags: ["claims_police_or_agency" as const],
          },
          explanationEn: "Impersonates telecom regulator.",
          explanationOr: "ଟେଲିକମ୍ ଅଧିକାରୀ ବୋଲି ମିଛ କହୁଛି।",
          receipt: { receiptId: "r-call-1", verifyUrl: PRUNE_VERIFY_URL },
        };
      },
    };

    const out = await checkCallRecording(
      new Uint8Array([1, 2, 3]),
      "audio/wav",
      stt,
      model,
    );

    expect(seenByModel).toContain("[REDACTED_NUMBER]");
    expect(seenByModel).not.toContain("123456789012");
    expect(out.modelCalled).toBe(true);
    expect(out.receipt?.receiptId).toBe("r-call-1");
    expect(out.verdict.kind).toBe("suspicious");
  });
});
