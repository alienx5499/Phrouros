import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EXTRA_COPY, getUiText } from "./extraCopy";

const ODIA = /[଀-୿]/;

describe("EXTRA_COPY", () => {
  it("contains no em or en dashes in Odia or English strings", () => {
    for (const [key, entry] of Object.entries(EXTRA_COPY)) {
      expect(/[–—]/.test(entry.en), `${key}.en`).toBe(false);
      expect(/[–—]/.test(entry.or), `${key}.or`).toBe(false);
    }
  });

  it("writes Odia for every flagged string and marks it for native review", () => {
    for (const [key, entry] of Object.entries(EXTRA_COPY)) {
      if (entry.status !== "needs-native-review") continue;
      expect(entry.reviewed, key).toBe(false);
      expect(ODIA.test(entry.or) || entry.or === entry.en, key).toBe(true);
    }
  });

  it("never leaves an English sentence in the Odia field", () => {
    // Brand-only strings (Prune shield) may stay Latin; anything with two or
    // more ordinary English words must be written in Odia.
    for (const [key, entry] of Object.entries(EXTRA_COPY)) {
      const latinOnly = !ODIA.test(entry.or);
      const words = entry.or.match(/\b[a-z]{3,}\b/g) ?? [];
      if (latinOnly) expect(words.length, key).toBeLessThan(2);
    }
  });
});

describe("UI components", () => {
  it("take every visible string from the copy files", () => {
    const dir = join(__dirname);
    // Proper names that are the same in both languages.
    const allowed = /^(Phrouros|cybercrime\.gov\.in|1930|English|ଓଡ଼ିଆ)$/;
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".tsx"))) {
      const src = readFileSync(join(dir, file), "utf8");
      for (const m of src.matchAll(
        />\s*([^<>{}\n]*[A-Za-z]{3,}[^<>{}\n]*?)\s*</g,
      )) {
        const text = (m[1] ?? "").trim();
        if (text && !text.includes("=>") && !text.includes("&&")) {
          expect(allowed.test(text), `${file}: "${text}"`).toBe(true);
        }
      }
      for (const m of src.matchAll(
        /(?:aria-label|alt|title|placeholder)="([^"]+)"/g,
      )) {
        expect(m[1], `${file}: attribute "${m[1]}"`).toBe("");
      }
    }
  });

  it("resolves keys from both copy files", () => {
    expect(getUiText("picker.banks", "or")).toBe("ବ୍ୟାଙ୍କ");
    expect(getUiText("home.tagline", "en")).toBe(
      "The watchman between you and the scammer",
    );
  });
});
