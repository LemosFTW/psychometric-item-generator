/**
 * Keys of the cached API data. Every hook builds its key here, so a mutation can refresh
 * exactly what it changed (for example, all lists of a scale's items after a review).
 */
export const queryKeys = {
  scales: ["scales"] as const,
  scale: (scaleId: number) => ["scales", scaleId] as const,
  connectors: ["connectors"] as const,
  providers: ["connectors", "providers"] as const,
};
