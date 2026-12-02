/** "01/12/2026, 19:30" (or "12/1/26, 7:30 PM") in the user's time zone. */
export function formatDateTime(isoDate: string, dateLocale: string): string {
  return new Intl.DateTimeFormat(dateLocale, { dateStyle: "short", timeStyle: "short" }).format(
    new Date(isoDate),
  );
}

/** "20%" for a ratio of 0.2. */
export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}
