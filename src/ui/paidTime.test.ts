import { describe, expect, it } from "vitest";
import { clampToNow, localInputValue } from "./paidTime";

const NOW = new Date(2026, 11, 12, 15, 7, 42);

describe("paidTime", () => {
  it("formats local time for a datetime-local input", () => {
    expect(localInputValue(NOW)).toBe("2026-12-12T15:07");
    expect(localInputValue(new Date(2026, 0, 5, 9, 3))).toBe(
      "2026-01-05T09:03",
    );
  });

  it("keeps a past time and pulls a future one back to now", () => {
    expect(clampToNow("2026-12-12T14:00", NOW)).toBe("2026-12-12T14:00");
    expect(clampToNow("2026-12-12T15:07", NOW)).toBe("2026-12-12T15:07");
    expect(clampToNow("2026-12-12T15:08", NOW)).toBe("2026-12-12T15:07");
    expect(clampToNow("2027-01-01T00:00", NOW)).toBe("2026-12-12T15:07");
    expect(clampToNow("", NOW)).toBe("");
  });
});
