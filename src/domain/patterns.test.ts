import { describe, expect, it } from "vitest";
import { analyzeMessage, decideVerdict } from "./patterns";

describe("pattern matching", () => {
  it("detects digital arrest in English and Odia", () => {
    const en = analyzeMessage(
      "This is Inspector Sharma from Mumbai Cyber Police. You are under digital arrest. Stay on this video call and do not tell anyone.",
    );
    expect(en.pattern).toBe("digital_arrest");
    expect(en.flags.length).toBeGreaterThan(0);

    const or = analyzeMessage(
      "ମୁଁ CBI ଅଫିସରୁ କହୁଛି। ଆପଣଙ୍କୁ ଡିଜିଟାଲ ଆରେଷ୍ଟ କରାଯାଇଛି। ଭିଡିଓ କଲ କାଟିବେ ନାହିଁ।",
    );
    expect(or.pattern).toBe("digital_arrest");
  });

  it("detects kyc_bank_block including electricity disconnection", () => {
    const res = analyzeMessage(
      "Dear consumer, your electricity connection will be disconnected tonight at 9.30 pm because your previous month bill was not updated. Please call our officer 98XXXXXX12.",
    );
    expect(res.pattern).toBe("kyc_bank_block");
  });

  it("detects courier_parcel, investment_trading, job_task, lottery_prize, sextortion_threat, relative_in_trouble", () => {
    expect(
      analyzeMessage(
        "FedEx customs: a parcel in your name contains illegal drugs and fake passports. Pay clearance fee now.",
      ).pattern,
    ).toBe("courier_parcel");

    expect(
      analyzeMessage(
        "Join our VIP trading group for guaranteed 300% profit in 7 days with zero risk.",
      ).pattern,
    ).toBe("investment_trading");

    expect(
      analyzeMessage(
        "Earn Rs 5000 daily by liking YouTube videos. Pay Rs 1000 registration deposit to unlock prepaid task.",
      ).pattern,
    ).toBe("job_task");

    expect(
      analyzeMessage(
        "Congratulations! You won Rs 25 lakh in KBC lottery. Pay processing fee to claim your prize.",
      ).pattern,
    ).toBe("lottery_prize");

    expect(
      analyzeMessage(
        "I have recorded your private video call. Pay Rs 50000 or I will leak this video to all your contacts.",
      ).pattern,
    ).toBe("sextortion_threat");

    expect(
      analyzeMessage(
        "Uncle I met with an accident, my phone broke so calling from new number. Send Rs 15000 urgently to hospital UPI.",
      ).pattern,
    ).toBe("relative_in_trouble");
  });

  it("highlights exact threat word spans", () => {
    const text = "Update KYC immediately or account will be blocked.";
    const res = analyzeMessage(text);
    expect(res.flags.length).toBeGreaterThan(0);
    for (const flag of res.flags) {
      expect(text.slice(flag.span[0], flag.span[1])).toBe(flag.text);
    }
  });

  it("never returns a safe verdict even when no known pattern matches", () => {
    const verdict = decideVerdict("Hello, see you at dinner at 8pm.", null);
    expect(verdict.kind).toBe("no_known_pattern");
  });

  it("detects live KYC expiry call transcript with mixed Devanagari and number words", () => {
    const transcript =
      "Hey, your KYC is going to expire tomorrow, please send three hundred rupees to एक्सिस क्रेडिट कार्ड रेट ऑफ यु पी आई।";
    const res = analyzeMessage(transcript);
    expect(res.pattern).toBe("kyc_bank_block");
    expect(res.flags.some((f) => f.id === "kyc_or_account_block_threat")).toBe(
      true,
    );
    expect(
      res.flags.some((f) => f.id === "pay_to_personal_upi_or_account"),
    ).toBe(true);

    const verdict = decideVerdict(transcript, null);
    expect(verdict.kind).toBe("suspicious");
    if (verdict.kind === "suspicious") {
      expect(verdict.pattern).toBe("kyc_bank_block");
    }
  });

  it("detects KYC expiry/update/block in any tense and Devanagari transcript terms", () => {
    const futureUpi = analyzeMessage(
      "Your KYC will expire soon, pay two thousand rupees to U P I.",
    );
    expect(futureUpi.pattern).toBe("kyc_bank_block");
    expect(
      futureUpi.flags.some((f) => f.id === "pay_to_personal_upi_or_account"),
    ).toBe(true);

    const devanagariKyc = analyzeMessage(
      "आपका केवाईसी अपडेट करना है, पाँच सौ रुपये यूपीआई पर भेजें।",
    );
    expect(devanagariKyc.pattern).toBe("kyc_bank_block");
    expect(
      devanagariKyc.flags.some(
        (f) => f.id === "pay_to_personal_upi_or_account",
      ),
    ).toBe(true);

    const mixedAccount = analyzeMessage(
      "Your बैंक क्रेडिट कार्ड अकाउंट will be ब्लॉक today, transfer five hundred rs.",
    );
    expect(mixedAccount.pattern).toBe("kyc_bank_block");
    expect(
      mixedAccount.flags.some((f) => f.id === "pay_to_personal_upi_or_account"),
    ).toBe(true);
  });
});

describe("Hindi digital arrest call transcripts", () => {
  it("flags a digital arrest call with no money ask", () => {
    const r = analyzeMessage(
      "मैं सीबीआई से बोल रहा हूँ, आपके नाम पर ड्रग्स का पार्सल पकड़ा गया है, आप डिजिटल अरेस्ट में हैं, किसी को मत बताइए",
    );
    expect(r.pattern).toBe("digital_arrest");
  });

  it("does not flag a real bank OTP message in Hindi as digital arrest", () => {
    const r = analyzeMessage(
      "आपका OTP 482913 है। किसी के साथ OTP साझा न करें। - SBI",
    );
    expect(r.pattern).not.toBe("digital_arrest");
  });
});
