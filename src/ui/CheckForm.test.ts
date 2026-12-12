import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CheckForm } from "./CheckForm";
import { callFailure } from "./callCheck";
import { getUiText } from "./extraCopy";

const noop = () => {};

function render(busy: boolean) {
  return renderToStaticMarkup(
    createElement(CheckForm, {
      lang: "en",
      text: "",
      onTextChange: noop,
      busy,
      errorKey: null,
      onSubmit: noop,
      focusOnMount: true,
    }),
  );
}

describe("CheckForm", () => {
  it("is just the paste check: no call controls here", () => {
    const html = render(false);
    expect(html).toContain('id="check-message-input"');
    expect(html).not.toContain("call-panel");
  });

  it("shows a loader and a pending note while a check is out", () => {
    const idle = render(false);
    expect(idle).not.toContain('role="status"');
    expect(idle).toMatch(/<button type="submit"(?![^>]*disabled)[^>]*>/);
    const html = render(true);
    expect(html).toMatch(/<button type="submit"[^>]*disabled/);
    expect(html).toContain('class="spinner"');
    expect(html).toContain(getUiText("check.busy", "en"));
    expect(html).toContain(getUiText("check.pendingNote", "en"));
    expect(html).toContain('role="status"');
  });

  it("turns a 503 from the call check into the unavailable notice", () => {
    expect(callFailure(503, null)).toBe("unavailable");
  });
});
