import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { type ItemFilters, itemsApi } from "../api/items";
import type { ItemUpdate } from "../api/types";
import { queryKeys } from "./queryKeys";

/** The items of a scale, filtered by construct, batch and status (Tarefa 6). */
export function useItems(scaleId: number, filters: ItemFilters = {}) {
  return useQuery({
    queryKey: queryKeys.filteredItems(scaleId, filters),
    queryFn: () => itemsApi.list(scaleId, filters),
  });
}

/**
 * Apply one review action to an item. Every list of the scale's items is refreshed, since
 * a change of status or construct moves the item between filtered lists, and so are the
 * constructs' batch pages and comparisons, which show the same items.
 */
export function useUpdateItem(scaleId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, changes }: { itemId: number; changes: ItemUpdate }) =>
      itemsApi.update(scaleId, itemId, changes),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.items(scaleId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.constructs(scaleId) }),
      ]),
  });
}
