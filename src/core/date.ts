const DAY = 86_400_000;

export function toIso(ms: number) {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number) {
  return toIso(Date.parse(iso) + days * DAY);
}

export function daysBetween(start: string, end: string) {
  return Math.round((Date.parse(end) - Date.parse(start)) / DAY);
}

/** Sort YYYY-MM-DD texts. */
export function byDay(first: string, second: string) {
  if (first === second) return 0;
  return first < second ? -1 : 1;
}

export function dayOfYear(year: number, index: number) {
  return toIso(Date.UTC(year, 0, 1 + index));
}
