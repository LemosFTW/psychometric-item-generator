import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { scalesApi } from "../api/scales";
import type { ScaleInput } from "../api/types";
import { queryKeys } from "./queryKeys";

/** Every scale, for the Escalas page. */
export function useScales() {
  return useQuery({ queryKey: queryKeys.scales, queryFn: scalesApi.list });
}

/** One scale. */
export function useScale(scaleId: number) {
  return useQuery({ queryKey: queryKeys.scale(scaleId), queryFn: () => scalesApi.get(scaleId) });
}

export function useCreateScale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ScaleInput) => scalesApi.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.scales }),
  });
}

export function useUpdateScale(scaleId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ScaleInput) => scalesApi.update(scaleId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.scales }),
  });
}

/** Deleting a scale removes its constructs, batches and items too. */
export function useDeleteScale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (scaleId: number) => scalesApi.remove(scaleId),
    onSuccess: (_answer, scaleId) => {
      queryClient.removeQueries({ queryKey: queryKeys.scale(scaleId) });
      return queryClient.invalidateQueries({ queryKey: queryKeys.scales, exact: true });
    },
  });
}
