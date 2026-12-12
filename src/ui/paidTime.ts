/** A Date as the value of a datetime-local input: local "YYYY-MM-DDTHH:mm". */
export function localInputValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** The typed time, or the current minute when it is later than now. */
export function clampToNow(value: string, now: Date): string {
  const ceiling = localInputValue(now);
  // Same fixed-width format, so string order is time order.
  return value > ceiling ? ceiling : value;
}
