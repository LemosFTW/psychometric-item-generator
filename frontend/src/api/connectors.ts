import { apiRequest } from "./client";
import type { ConnectionTestResult, Connector, ConnectorInput, Provider } from "./types";

/** LLM connectors (RF03). No response carries an API key, only `has_api_key` (RNF02). */
export const connectorsApi = {
  providers: () => apiRequest<Provider[]>("/connectors/providers"),
  list: () => apiRequest<Connector[]>("/connectors"),
  get: (connectorId: number) => apiRequest<Connector>(`/connectors/${connectorId}`),
  create: (data: ConnectorInput) =>
    apiRequest<Connector>("/connectors", { method: "POST", body: data }),
  update: (connectorId: number, data: ConnectorInput) =>
    apiRequest<Connector>(`/connectors/${connectorId}`, { method: "PUT", body: data }),
  remove: (connectorId: number) =>
    apiRequest<undefined>(`/connectors/${connectorId}`, { method: "DELETE" }),
  setDefault: (connectorId: number) =>
    apiRequest<Connector>(`/connectors/${connectorId}/default`, { method: "POST" }),
  test: (connectorId: number) =>
    apiRequest<ConnectionTestResult>(`/connectors/${connectorId}/test`, { method: "POST" }),
  testDraft: (data: ConnectorInput) =>
    apiRequest<ConnectionTestResult>("/connectors/test", { method: "POST", body: data }),
};
