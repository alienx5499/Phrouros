import { describe, expect, it } from "vitest";
import { round4 } from "./eval";

describe("round4", () => {
  it("rounds numbers to four decimal places", () => {
    expect(round4(0)).toBe(0);
    expect(round4(1)).toBe(1);
    expect(round4(0.12344)).toBe(0.1234);
    expect(round4(0.12345)).toBe(0.1235);
    expect(round4(2 / 3)).toBe(0.6667);
  });
});
