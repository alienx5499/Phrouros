import { describe, expect, it } from "vitest";
import { PAYEE_OPTIONS, searchPayees } from "./banks";

describe("searchPayees", () => {
  it("lists every option for an empty query, banks before apps", () => {
    expect(searchPayees("  ")).toHaveLength(PAYEE_OPTIONS.length);
    const kinds = PAYEE_OPTIONS.map((o) => o.kind);
    expect(kinds.lastIndexOf("bank")).toBeLessThan(kinds.indexOf("app"));
  });

  it("matches English, short forms and Odia, ignoring case and spaces", () => {
    expect(searchPayees("sbi").map((o) => o.en)).toEqual([
      "State Bank of India",
    ]);
    expect(searchPayees("gpay").map((o) => o.en)).toEqual(["Google Pay"]);
    expect(searchPayees("phone pe").map((o) => o.en)).toEqual(["PhonePe"]);
    expect(searchPayees("ଉତ୍କଳ").map((o) => o.en)).toEqual([
      "Utkal Grameen Bank",
    ]);
    expect(searchPayees("odisha gram").length).toBe(2);
  });

  it("returns nothing for an unknown name, so the typed text is kept as Other", () => {
    expect(searchPayees("Fincare Small Finance")).toEqual([]);
  });
});
