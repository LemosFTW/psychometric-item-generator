import { apiRequest } from "./client";
import type { Construct, ConstructInput, Scale, ScaleInput } from "./types";

/** Scales (RF01). */
export const scalesApi = {
  list: () => apiRequest<Scale[]>("/scales"),
  get: (scaleId: number) => apiRequest<Scale>(`/scales/${scaleId}`),
  create: (data: ScaleInput) => apiRequest<Scale>("/scales", { method: "POST", body: data }),
  update: (scaleId: number, data: ScaleInput) =>
    apiRequest<Scale>(`/scales/${scaleId}`, { method: "PUT", body: data }),
  remove: (scaleId: number) => apiRequest<undefined>(`/scales/${scaleId}`, { method: "DELETE" }),
};

/** Constructs of a scale (RF02). */
export const constructsApi = {
  list: (scaleId: number) => apiRequest<Construct[]>(`/scales/${scaleId}/constructs`),
  get: (scaleId: number, constructId: number) =>
    apiRequest<Construct>(`/scales/${scaleId}/constructs/${constructId}`),
  create: (scaleId: number, data: ConstructInput) =>
    apiRequest<Construct>(`/scales/${scaleId}/constructs`, { method: "POST", body: data }),
  update: (scaleId: number, constructId: number, data: ConstructInput) =>
    apiRequest<Construct>(`/scales/${scaleId}/constructs/${constructId}`, {
      method: "PUT",
      body: data,
    }),
  remove: (scaleId: number, constructId: number) =>
    apiRequest<undefined>(`/scales/${scaleId}/constructs/${constructId}`, { method: "DELETE" }),
};
