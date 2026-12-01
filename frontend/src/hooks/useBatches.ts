import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { batchesApi } from "../api/batches";
import type { BatchInput } from "../api/types";
import { BATCH_POLL_INTERVAL, queryKeys } from "./queryKeys";

/**
 * The batch history of a construct (RF09). While any batch is running, the list is asked
 * again every few seconds, so it moves to "Concluído" on its own (Tarefa 5, RNF06).
 */
export function useBatches(scaleId: number, constructId: number) {
  return useQuery({
    queryKey: queryKeys.batches(scaleId, constructId),
    queryFn: () => batchesApi.list(scaleId, constructId),
    refetchInterval: (query) =>
      query.state.data?.some((batch) => batch.status === "running") ? BATCH_POLL_INTERVAL : false,
  });
}

/** One batch with its prompt and raw answer; asked again while it is running. */
export function useBatch(scaleId: number, constructId: number, batchId: number) {
  return useQuery({
    queryKey: queryKeys.batch(scaleId, constructId, batchId),
    queryFn: () => batchesApi.get(scaleId, constructId, batchId),
    refetchInterval: (query) =>
      query.state.data?.status === "running" ? BATCH_POLL_INTERVAL : false,
  });
}

/** Start a batch; it comes back running and the history polls it until it finishes. */
export function useStartBatch(scaleId: number, constructId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BatchInput) => batchesApi.start(scaleId, constructId, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.batches(scaleId, constructId) }),
  });
}

/** Two completed batches side by side (F5); disabled until both are chosen. */
export function useComparison(
  scaleId: number,
  constructId: number,
  first: number | null,
  second: number | null,
) {
  return useQuery({
    queryKey: queryKeys.comparison(scaleId, constructId, first ?? 0, second ?? 0),
    queryFn: () => batchesApi.compare(scaleId, constructId, first ?? 0, second ?? 0),
    enabled: first !== null && second !== null,
  });
}
