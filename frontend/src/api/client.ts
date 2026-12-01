import axios, { type AxiosResponse } from "axios";

import { ApiError, CLIENT_ERROR_CODES } from "./errors";

export const API_PREFIX = "/api";

type QueryValue = string | number | boolean | null | undefined;
type Query = Record<string, QueryValue>;

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
}

/** The HTTP client of the application; every request goes to the API under /api. */
export const http = axios.create({ baseURL: API_PREFIX });

/**
 * Send a request to the API and return its JSON body; every failure becomes an ApiError.
 *
 * Steps:
 *   1. Leave out query values that are empty (axios drops undefined and null, not "").
 *   2. Send the request; axios sends the body as JSON.
 *   3. On failure, turn the error into an ApiError (see `toApiError`):
 *      3.1. no answer at all becomes "network_error";
 *      3.2. `{code, detail}` from the services keeps the server's code (404, 409, 422);
 *      3.3. FastAPI's own validation answer (422 without a code) becomes "validation_error";
 *      3.4. anything else becomes "unexpected_error".
 *   4. Return nothing for 204 No Content, otherwise the parsed JSON.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  // 1.
  const params = withoutEmptyValues(options.query);
  let response: AxiosResponse<T>;
  try {
    // 2.
    response = await http.request<T>({
      url: path,
      method: options.method ?? "GET",
      data: options.body,
      params,
    });
  } catch (error) {
    // 3.
    throw toApiError(error);
  }
  // 4.
  return response.status === 204 ? (undefined as T) : response.data;
}

/** Full address of an API path, such as a file download link, with its query string. */
export function apiUrl(path: string, query?: Query): string {
  return http.getUri({ url: path, params: withoutEmptyValues(query) });
}

function withoutEmptyValues(query: Query = {}): Query {
  return Object.fromEntries(
    Object.entries(query).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  );
}

function toApiError(error: unknown): ApiError {
  if (!axios.isAxiosError(error)) {
    return new ApiError(CLIENT_ERROR_CODES.unexpected, String(error), 0);
  }
  const response = error.response;
  // 3.1.
  if (response === undefined) {
    return new ApiError(CLIENT_ERROR_CODES.network, "The server could not be reached.", 0);
  }
  const body: unknown = response.data;
  // 3.2.
  if (isRecord(body) && typeof body.code === "string") {
    const detail = typeof body.detail === "string" ? body.detail : "";
    return new ApiError(body.code, detail, response.status);
  }
  // 3.3.
  if (response.status === 422 && isRecord(body)) {
    return new ApiError(CLIENT_ERROR_CODES.validation, JSON.stringify(body.detail), 422);
  }
  // 3.4.
  return new ApiError(CLIENT_ERROR_CODES.unexpected, response.statusText, response.status);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
