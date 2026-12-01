import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { connectorsApi } from "../api/connectors";
import type { ConnectorInput } from "../api/types";
import { queryKeys } from "./queryKeys";

/** Every connector, for the Conectores page and the generation form. */
export function useConnectors() {
  return useQuery({ queryKey: queryKeys.connectors, queryFn: connectorsApi.list });
}

/** One connector, for its edit form. */
export function useConnector(connectorId: number) {
  return useQuery({
    queryKey: queryKeys.connector(connectorId),
    queryFn: () => connectorsApi.get(connectorId),
  });
}

/** The provider types a connector can use, with what each one's form needs. */
export function useProviders() {
  return useQuery({
    queryKey: queryKeys.providers,
    queryFn: connectorsApi.providers,
    // The list only changes when the server is updated.
    staleTime: Infinity,
  });
}

function useRefreshConnectors() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.connectors });
}

export function useCreateConnector() {
  const refresh = useRefreshConnectors();
  return useMutation({
    mutationFn: (data: ConnectorInput) => connectorsApi.create(data),
    onSuccess: refresh,
  });
}

export function useUpdateConnector(connectorId: number) {
  const refresh = useRefreshConnectors();
  return useMutation({
    mutationFn: (data: ConnectorInput) => connectorsApi.update(connectorId, data),
    onSuccess: refresh,
  });
}

export function useDeleteConnector() {
  const refresh = useRefreshConnectors();
  return useMutation({
    mutationFn: (connectorId: number) => connectorsApi.remove(connectorId),
    onSuccess: refresh,
  });
}

export function useSetDefaultConnector() {
  const refresh = useRefreshConnectors();
  return useMutation({
    mutationFn: (connectorId: number) => connectorsApi.setDefault(connectorId),
    onSuccess: refresh,
  });
}

/** Test a stored connector; the result says whether it worked and, if not, why. */
export function useTestConnector() {
  return useMutation({ mutationFn: (connectorId: number) => connectorsApi.test(connectorId) });
}

/** Test connector data before saving it (Tarefa 3: test, then save). */
export function useTestConnectorDraft() {
  return useMutation({ mutationFn: (data: ConnectorInput) => connectorsApi.testDraft(data) });
}
