import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ModeTabs } from "./ModeTabs";

describe("ModeTabs", () => {
  const html = renderToStaticMarkup(
    createElement(ModeTabs, {
      tabs: [
        { id: "message", label: "Message" },
        { id: "call", label: "Call" },
      ],
      current: "call",
      onSelect: () => {},
      label: "Check",
    }),
  );

  it("marks the current tab selected and only it focusable", () => {
    expect(html).toContain('role="tablist"');
    expect(html).toMatch(
      /id="call-tab"[^>]*aria-selected="true"[^>]*tabindex="0"/,
    );
    expect(html).toMatch(
      /id="message-tab"[^>]*aria-selected="false"[^>]*tabindex="-1"/,
    );
    expect(html).toContain('aria-controls="call-panel"');
  });
});
