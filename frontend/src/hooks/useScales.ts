import { useQuery } from "@tanstack/react-query";

import { scalesApi } from "../api/scales";
import { queryKeys } from "./queryKeys";

/** Every scale, for the Escalas page. */
export function useScales() {
  return useQuery({ queryKey: queryKeys.scales, queryFn: scalesApi.list });
}
