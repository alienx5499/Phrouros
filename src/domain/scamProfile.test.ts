import patternsData from "@data/patterns.json";
import { describe, expect, it } from "vitest";
import { scamProfile } from "./scamProfile";
import type { PatternId } from "./types";

describe("scamProfile", () => {
  it("uses the Odia example in Odia when one exists, else English", () => {
    expect(scamProfile("digital_arrest", "or").exampleLang).toBe("or");
    expect(scamProfile("digital_arrest", "en").exampleLang).toBe("en");
    expect(scamProfile("job_task", "or").exampleLang).toBe("en");
  });

  it("marks only text that is really in the example", () => {
    for (const p of patternsData) {
      for (const lang of ["or", "en"] as const) {
        const prof = scamProfile(p.id as PatternId, lang);
        expect(p.examples).toContain(prof.example);
        for (const m of prof.marks) {
          expect(prof.example.slice(m.span[0], m.span[1])).toBe(m.text);
        }
      }
    }
  });

  it("splits the pattern's own flags into what they ask for and how they scare", () => {
    const prof = scamProfile("kyc_bank_block", "en");
    expect(prof.asks).toEqual([
      "asks_otp_pin_password",
      "asks_remote_access_app",
    ]);
    expect(prof.warns).toContain("kyc_or_account_block_threat");
    expect(prof.sourceHost).toBe("rbi.org.in");
  });
});
