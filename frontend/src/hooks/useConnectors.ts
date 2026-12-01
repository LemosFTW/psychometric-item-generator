import { useQuery } from "@tanstack/react-query";

import { connectorsApi } from "../api/connectors";
import { queryKeys } from "./queryKeys";

/** Every connector, for the Conectores page. */
export function useConnectors() {
  return useQuery({ queryKey: queryKeys.connectors, queryFn: connectorsApi.list });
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
