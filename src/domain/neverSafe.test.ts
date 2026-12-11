import { describe, expect, it } from "vitest";
import { checkNeverSafe } from "./neverSafe";
import { decideVerdict } from "./patterns";

describe("neverSafe rules", () => {
  it("flags requests for OTP, PIN, or password", () => {
    const matches = checkNeverSafe(
      "Your KYC is pending. Share the 6 digit OTP to keep your account active.",
    );
    expect(matches.some((m) => m.id === "asks_otp_pin_password")).toBe(true);
    expect(matches.some((m) => m.text.toLowerCase().includes("otp"))).toBe(
      true,
    );
  });

  it("flags requests for screen-sharing or remote-access apps", () => {
    const matches = checkNeverSafe(
      "Download AnyDesk from Play Store so our officer can verify your card.",
    );
    expect(matches.some((m) => m.id === "asks_remote_access_app")).toBe(true);
  });

  it("flags demands for money to verify or clear a case", () => {
    const matches = checkNeverSafe(
      "Transfer your savings to the RBI verification account to clear your name. It will be refunded.",
    );
    expect(matches.some((m) => m.id === "asks_money_to_verify")).toBe(true);
  });

  it("ignores genuine advice that negates sharing OTP or remote access", () => {
    const matches = checkNeverSafe(
      "Your pension is credited. Bank never asks for your OTP or PIN. Do not install AnyDesk.",
    );
    expect(matches).toHaveLength(0);
  });

  it("ignores Odia genuine advice negating OTP", () => {
    const matches = checkNeverSafe(
      "ଆପଣଙ୍କ ପେନସନ ଟଙ୍କା ଖାତାରେ ଜମା ହୋଇଛି। ବ୍ୟାଙ୍କ କେବେ ବି OTP ମାଗେ ନାହିଁ।",
    );
    expect(matches).toHaveLength(0);
  });

  it("always wins over an empty or disagreeing model opinion", () => {
    const verdict = decideVerdict(
      "Please share your ATM PIN and OTP for verification.",
      { pattern: null, flags: [] },
    );
    expect(verdict.kind).toBe("suspicious");
    expect(verdict.neverSafeTriggered).toBe(true);
  });

  it("flags Devanagari OTP requests and ignores negated Devanagari OTP advice", () => {
    const matches = checkNeverSafe("अपना ओटीपी बताओ नहीं तो खाता बंद हो जाएगा।");
    expect(matches.some((m) => m.id === "asks_otp_pin_password")).toBe(true);

    const negated = checkNeverSafe("Bank never asks for your ओटीपी or PIN.");
    expect(negated).toHaveLength(0);
  });

  it("never returns no_known_pattern when asking for money or OTP/PIN to keep KYC or account active", () => {
    const moneyForKyc = decideVerdict(
      "Send three hundred rupees to keep your KYC active.",
      null,
    );
    expect(moneyForKyc.kind).toBe("suspicious");
    expect(moneyForKyc.neverSafeTriggered).toBe(true);

    const moneyForAccount = decideVerdict(
      "Pay Rs 500 to keep your bank account active.",
      null,
    );
    expect(moneyForAccount.kind).toBe("suspicious");
    expect(moneyForAccount.neverSafeTriggered).toBe(true);
  });
});
