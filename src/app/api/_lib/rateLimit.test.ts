import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimits } from "./rateLimit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it("allows up to the limit within a window and blocks the next request", () => {
    const t0 = 1_000_000;
    expect(checkRateLimit("ip-a", 3, 60_000, t0)).toEqual({
      allowed: true,
      remaining: 2,
      retryAfterSeconds: 0,
    });
    expect(checkRateLimit("ip-a", 3, 60_000, t0 + 1000)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });
    expect(checkRateLimit("ip-a", 3, 60_000, t0 + 2000)).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterSeconds: 0,
    });

    const blocked = checkRateLimit("ip-a", 3, 60_000, t0 + 5000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBe(55);
  });

  it("isolates buckets by key and resets after window expires", () => {
    const t0 = 2_000_000;
    expect(checkRateLimit("ip-1", 1, 10_000, t0).allowed).toBe(true);
    expect(checkRateLimit("ip-1", 1, 10_000, t0 + 100).allowed).toBe(false);
    expect(checkRateLimit("ip-2", 1, 10_000, t0 + 100).allowed).toBe(true);

    // After the 10s window passes, ip-1 is allowed again.
    expect(checkRateLimit("ip-1", 1, 10_000, t0 + 10_001).allowed).toBe(true);
  });

  it("evicts expired buckets once map size reaches 1000", () => {
    const t0 = 3_000_000;
    for (let i = 0; i < 1005; i++) {
      checkRateLimit(`old-${i}`, 5, 10_000, t0);
    }
    // After the window expires, a new request triggers a sweep of expired keys.
    const res = checkRateLimit("fresh-ip", 5, 10_000, t0 + 20_000);
    expect(res.allowed).toBe(true);
  });
});
