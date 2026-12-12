import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { withMaskedChips } from "./maskedChips";

const html = (text: string) =>
  renderToStaticMarkup(
    createElement(Fragment, null, ...withMaskedChips(text, "hidden")),
  );

describe("withMaskedChips", () => {
  it("turns a half-masked UPI ID into a grouped lock chip", () => {
    const out = html("fee to 98XXXXXX12@upi now");
    expect(out).toContain("98XXX XXX12@upi");
    expect(out).toContain('class="masked-chip"');
    expect(out).toContain('class="sr-only">hidden');
    expect(out).not.toContain("98XXXXXX12@upi");
  });

  it("turns a bracketed placeholder into a chip with the hidden word", () => {
    const out = html("Telegram: @[recruiter]");
    expect(out).toContain("@");
    expect(out).not.toContain("[recruiter]");
    expect(out).toContain(">hidden<");
  });

  it("leaves ordinary text alone", () => {
    expect(html("Pay Rs 1,500 now")).toBe("Pay Rs 1,500 now");
  });
});
