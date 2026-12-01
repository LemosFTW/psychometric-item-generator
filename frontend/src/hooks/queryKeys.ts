import type { ItemFilters } from "../api/items";

/**
 * Keys of the cached API data. Every hook builds its key here, so a mutation can refresh
 * exactly what it changed. Keys nest under their parent (a scale's items live under the
 * scale), so invalidating a prefix refreshes everything below it.
 */
export const queryKeys = {
  scales: ["scales"] as const,
  scale: (scaleId: number) => ["scales", scaleId] as const,
  constructs: (scaleId: number) => ["scales", scaleId, "constructs"] as const,
  construct: (scaleId: number, constructId: number) =>
    ["scales", scaleId, "constructs", constructId] as const,
  batches: (scaleId: number, constructId: number) =>
    ["scales", scaleId, "constructs", constructId, "batches"] as const,
  batch: (scaleId: number, constructId: number, batchId: number) =>
    ["scales", scaleId, "constructs", constructId, "batches", batchId] as const,
  comparison: (scaleId: number, constructId: number, first: number, second: number) =>
    ["scales", scaleId, "constructs", constructId, "comparison", first, second] as const,
  items: (scaleId: number) => ["scales", scaleId, "items"] as const,
  filteredItems: (scaleId: number, filters: ItemFilters) =>
    ["scales", scaleId, "items", filters] as const,
  connectors: ["connectors"] as const,
  connector: (connectorId: number) => ["connectors", connectorId] as const,
  providers: ["providers"] as const,
};

/** How often a running batch is checked, in milliseconds (RNF06). */
export const BATCH_POLL_INTERVAL = 2000;
