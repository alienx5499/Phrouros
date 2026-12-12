import { describe, expect, it, vi } from "vitest";
import { waitForPageReady } from "./pageReady";

type Fake = { decode?: () => Promise<void>; top?: number; art?: boolean };

function doc(imgs: Fake[], fonts?: Promise<unknown>) {
  return {
    defaultView: { innerHeight: 800 },
    fonts: fonts ? { ready: fonts } : undefined,
    images: imgs.map((i) => ({
      decode: i.decode,
      hasAttribute: () => Boolean(i.art),
      getAttribute: () => null,
      getBoundingClientRect: () => ({
        width: 10,
        top: i.top ?? 0,
        bottom: (i.top ?? 0) + 10,
      }),
    })),
  } as unknown as Document;
}

describe("waitForPageReady", () => {
  it("waits for fonts and above-the-fold images, ignores the rest", async () => {
    let fontsDone = false;
    let heroDone = false;
    const fonts = new Promise<void>((r) =>
      setTimeout(() => {
        fontsDone = true;
        r();
      }, 20),
    );
    const hero = {
      decode: () =>
        new Promise<void>((r) =>
          setTimeout(() => {
            heroDone = true;
            r();
          }, 40),
        ),
    };
    const below = { top: 5000, decode: () => new Promise<void>(() => {}) };
    await waitForPageReady(doc([hero, below], fonts), 1000);
    expect(fontsDone && heroDone).toBe(true);
  });

  it("treats a failed decode as ready", async () => {
    const bad = { decode: () => Promise.reject(new Error("broken")) };
    await expect(waitForPageReady(doc([bad]), 1000)).resolves.toBeUndefined();
  });

  it("resolves on timeout when an asset never settles", async () => {
    vi.useFakeTimers();
    const stuck = { art: true, decode: () => new Promise<void>(() => {}) };
    const p = waitForPageReady(doc([stuck], new Promise(() => {})), 6000);
    await vi.advanceTimersByTimeAsync(6000);
    await expect(p).resolves.toBeUndefined();
    vi.useRealTimers();
  });

  it("runs when inlined as source, as the loader script does", async () => {
    const run = new Function(`return ${waitForPageReady.toString()}`)();
    await expect(run(doc([]), 50)).resolves.toBeUndefined();
  });
});
