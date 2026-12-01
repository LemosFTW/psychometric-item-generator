const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

/** "01/12/2026, 19:30" in the user's time zone. */
export function formatDateTime(isoDate: string): string {
  return dateTime.format(new Date(isoDate));
}

/** "20%" for a ratio of 0.2. */
export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}
