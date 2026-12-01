import { apiRequest } from "./client";
import type { Batch, BatchComparison, BatchInput, BatchSummary } from "./types";

const batchesPath = (scaleId: number, constructId: number) =>
  `/scales/${scaleId}/constructs/${constructId}/batches`;

/** Generation batches of a construct (RF04, RF09). */
export const batchesApi = {
  list: (scaleId: number, constructId: number) =>
    apiRequest<BatchSummary[]>(batchesPath(scaleId, constructId)),
  get: (scaleId: number, constructId: number, batchId: number) =>
    apiRequest<Batch>(`${batchesPath(scaleId, constructId)}/${batchId}`),
  /** Starts the batch; it comes back running and is polled with `get` until it finishes. */
  start: (scaleId: number, constructId: number, data: BatchInput) =>
    apiRequest<Batch>(batchesPath(scaleId, constructId), { method: "POST", body: data }),
  compare: (scaleId: number, constructId: number, first: number, second: number) =>
    apiRequest<BatchComparison>(`${batchesPath(scaleId, constructId)}/compare`, {
      query: { first, second },
    }),
};
