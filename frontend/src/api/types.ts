/**
 * Names for the API's data, taken from the types generated from the backend's OpenAPI
 * schema (schema.d.ts, refreshed with `npm run api:types`).
 */
import type { components } from "./schema";

type Schemas = components["schemas"];

export type Scale = Schemas["ScaleRead"];
export type ScaleInput = Schemas["ScaleInput"];
export type Construct = Schemas["ConstructRead"];
export type ConstructInput = Schemas["ConstructInput"];
export type Connector = Schemas["ConnectorRead"];
export type ConnectorInput = Schemas["ConnectorInput"];
export type Provider = Schemas["ProviderRead"];
export type ConnectionTestResult = Schemas["ConnectionTestResult"];
export type Batch = Schemas["BatchRead"];
export type BatchSummary = Schemas["BatchSummary"];
export type BatchInput = Schemas["BatchInput"];
export type BatchComparison = Schemas["BatchComparison"];
export type BatchStatus = Schemas["BatchStatus"];
export type Item = Schemas["ItemRead"];
export type ItemUpdate = Schemas["ItemUpdate"];
export type ItemStatus = Schemas["ItemStatus"];
export type ExportScope = Schemas["ExportScope"];
export type ExportFormat = "xlsx" | "csv";
