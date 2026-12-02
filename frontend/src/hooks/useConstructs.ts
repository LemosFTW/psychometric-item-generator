import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { constructsApi } from "../api/scales";
import type { ConstructInput } from "../api/types";
import { queryKeys } from "./queryKeys";

/** The constructs of a scale. */
export function useConstructs(scaleId: number) {
  return useQuery({
    queryKey: queryKeys.constructs(scaleId),
    queryFn: () => constructsApi.list(scaleId),
  });
}

/** One construct of a scale; `enabled` false skips the request (no construct to show). */
export function useConstruct(scaleId: number, constructId: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.construct(scaleId, constructId),
    queryFn: () => constructsApi.get(scaleId, constructId),
    enabled,
  });
}

export function useCreateConstruct(scaleId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ConstructInput) => constructsApi.create(scaleId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.constructs(scaleId) }),
  });
}

export function useUpdateConstruct(scaleId: number, constructId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ConstructInput) => constructsApi.update(scaleId, constructId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.constructs(scaleId) }),
  });
}

/** Deleting a construct removes its batches and items too. */
export function useDeleteConstruct(scaleId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (constructId: number) => constructsApi.remove(scaleId, constructId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.scale(scaleId) }),
  });
}
