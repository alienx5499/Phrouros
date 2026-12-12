// Eight drawn levels of the golden-hour bowl: it sits lower each seventh of
// the hour and is under by the end (frames 6 and 7 are only water). With no
// time known it stays at the top level.
export function bowlFrame(sink: number | null): number {
  return sink === null ? 0 : Math.min(7, Math.max(0, Math.floor(sink * 7)));
}
