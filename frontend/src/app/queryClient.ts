import { QueryClient } from "@tanstack/react-query";

import { ApiError } from "../api/errors";

/**
 * Build the cache of API data. Errors the server answered on purpose (4xx with a code) are
 * not retried, since asking again gives the same answer; network failures are retried once.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) =>
          failureCount < 1 && !(error instanceof ApiError && error.status >= 400),
        refetchOnWindowFocus: false,
      },
    },
  });
}
