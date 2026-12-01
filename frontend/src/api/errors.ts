/** Error raised by the API client. `code` is stable and is what the interface translates. */
export class ApiError extends Error {
  constructor(
    /** Stable code: one sent by the server, or a client one such as "network_error". */
    readonly code: string,
    /** English detail from the server, kept for logs and as a last-resort message. */
    readonly detail: string,
    /** HTTP status, or 0 when the server could not be reached. */
    readonly status: number,
  ) {
    super(detail);
    this.name = "ApiError";
  }
}

/** Codes created by the client itself, for failures that never reach a server answer. */
export const CLIENT_ERROR_CODES = {
  network: "network_error",
  validation: "validation_error",
  unexpected: "unexpected_error",
} as const;
