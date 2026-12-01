import { apiRequest } from "./client";
import type { Item, ItemStatus, ItemUpdate } from "./types";

export interface ItemFilters {
  status?: ItemStatus;
  constructId?: number;
  batchId?: number;
}

/** Item review (RF07). Each review action is a PATCH with the fields it changes. */
export const itemsApi = {
  list: (scaleId: number, filters: ItemFilters = {}) =>
    apiRequest<Item[]>(`/scales/${scaleId}/items`, {
      query: {
        status: filters.status,
        construct_id: filters.constructId,
        batch_id: filters.batchId,
      },
    }),
  update: (scaleId: number, itemId: number, changes: ItemUpdate) =>
    apiRequest<Item>(`/scales/${scaleId}/items/${itemId}`, { method: "PATCH", body: changes }),
};
