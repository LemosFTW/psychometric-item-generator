import type { Item } from "../../api/types";

/**
 * Pure rules of the duplicate marks shown on the comparison page (Tarefa 7): which items
 * repeat which, which items are linked, how many pairs span the two batches.
 */

/** For each original, the codes of the items marked as repeating it. */
export function repeatedBy(items: Item[]): ReadonlyMap<number, string[]> {
  const codes = new Map<number, string[]>();
  for (const item of items) {
    if (item.duplicate_of_id !== null) {
      codes.set(item.duplicate_of_id, [...(codes.get(item.duplicate_of_id) ?? []), item.code]);
    }
  }
  return codes;
}

/** Duplicates whose original is in the other batch; a duplicate inside one batch is not counted. */
export function crossBatchPairCount(items: Item[]): number {
  const batchOf = new Map(items.map((item) => [item.id, item.batch_id]));
  return items.filter((item) => {
    const originalBatch =
      item.duplicate_of_id === null ? undefined : batchOf.get(item.duplicate_of_id);
    return originalBatch !== undefined && originalBatch !== item.batch_id;
  }).length;
}

/**
 * The item and everything it is linked to: its original and the items that repeat it.
 *
 * Steps:
 *   1. Nothing under the pointer or focus: nothing lit.
 *   2. Light the item, its original (if any) and every item marked as repeating it.
 */
export function linkedIds(item: Item | null, items: Item[]): ReadonlySet<number> {
  // 1.
  if (!item) {
    return new Set();
  }
  // 2.
  const ids = new Set([item.id]);
  if (item.duplicate_of_id !== null) {
    ids.add(item.duplicate_of_id);
  }
  for (const other of items) {
    if (other.duplicate_of_id === item.id) {
      ids.add(other.id);
    }
  }
  return ids;
}
