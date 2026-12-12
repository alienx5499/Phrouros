// Resolves when the page's critical assets are ready: fonts, plus every image
// that is above the fold or marked priority. Always resolves by `ms`, so a
// broken asset can never trap the page. Self-contained on purpose: the loader
// script inlines this function's source, so it must not reference anything
// outside itself.
export function waitForPageReady(doc: Document, ms: number): Promise<void> {
  const view = doc.defaultView;
  const height = view ? view.innerHeight : 0;
  const jobs: Promise<unknown>[] = [];
  for (const img of Array.from(doc.images)) {
    const box = img.getBoundingClientRect();
    const critical =
      img.hasAttribute("data-art") ||
      img.getAttribute("fetchpriority") === "high" ||
      (box.width > 0 && box.top < height && box.bottom > 0);
    if (!critical) continue;
    jobs.push(
      img.decode ? img.decode().catch(() => undefined) : Promise.resolve(),
    );
  }
  if (doc.fonts?.ready) jobs.push(doc.fonts.ready);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, ms);
  });
  return Promise.race([Promise.all(jobs).then(() => undefined), timeout]).then(
    () => clearTimeout(timer),
    () => clearTimeout(timer),
  );
}
