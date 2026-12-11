import { describe, expect, it } from "vitest";
import {
  getPatternExplanation,
  getPatternName,
  hasEmOrEnDash,
  selectCopy,
} from "./copy";

describe("copy selection", () => {
  it("returns Odia copy by default and English when toggled", () => {
    const orCopy = selectCopy("home.tagline", "or");
    const enCopy = selectCopy("home.tagline", "en");
    expect(orCopy.text).toBe("ଆପଣ ଓ ଠକ ମଝିରେ ପହରାଦାର");
    expect(orCopy.reviewed).toBe(true);
    expect(enCopy.text).toBe("The watchman between you and the scammer");
  });

  it("returns pattern name and explanation in Odia and English", () => {
    expect(getPatternName("digital_arrest", "or")).toBe("ଡିଜିଟାଲ ଆରେଷ୍ଟ");
    expect(getPatternName("digital_arrest", "en")).toBe("Digital arrest");
    expect(getPatternExplanation("digital_arrest", "or").text).toContain(
      "1930",
    );
  });

  it("contains no em or en dashes in UI copy", () => {
    expect(hasEmOrEnDash("home.tagline", "or")).toBe(false);
    expect(hasEmOrEnDash("home.tagline", "en")).toBe(false);
  });
});
