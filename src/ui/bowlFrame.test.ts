import { describe, expect, it } from "vitest";
import { bowlFrame } from "./bowlFrame";

describe("bowlFrame", () => {
  it("maps the hour onto the eight drawn levels", () => {
    expect(bowlFrame(null)).toBe(0);
    expect(bowlFrame(0)).toBe(0);
    expect(bowlFrame(0.5)).toBe(3);
    expect(bowlFrame(0.99)).toBe(6);
    expect(bowlFrame(1)).toBe(7);
  });
});
