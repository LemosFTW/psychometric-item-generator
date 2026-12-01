import { ApiError } from "../api/errors";
import { ERROR_MESSAGES, errorMessage } from "./errorMessages";

// The backend's source, read at test time: every error code it can send must have a
// Portuguese message here (RNF05).
const backendSources = import.meta.glob<string>("../../../backend/app/**/*.py", {
  query: "?raw",
  import: "default",
  eager: true,
});
const CODE_PATTERN = /"((?:scale|construct|connector|batch|item|export)_[a-z_]+)"/g;
const FIELD_NAMES = new Set(["scale_id", "construct_id"]);

describe("error messages", () => {
  test("given the backend source, when collecting its error codes, then each has a message", () => {
    // Given
    const sources = Object.values(backendSources);
    expect(sources.length).toBeGreaterThan(10);

    // When
    const codes = new Set(
      sources.flatMap((source) => [...source.matchAll(CODE_PATTERN)].map((match) => match[1])),
    );

    // Then
    const missing = [...codes].filter(
      (code): code is string =>
        code !== undefined && !FIELD_NAMES.has(code) && !(code in ERROR_MESSAGES),
    );
    expect(missing).toEqual([]);
  });

  test("given a code the interface does not know, when showing it, then a generic message is used", () => {
    // Given
    const error = new ApiError("brand_new_code", "Something new.", 400);

    // When
    const message = errorMessage(error);

    // Then
    expect(message).toBe(ERROR_MESSAGES.unexpected_error);
  });

  test("given something that is not an ApiError, when showing it, then a generic message is used", () => {
    // Given
    const error = new TypeError("boom");

    // When
    const message = errorMessage(error);

    // Then
    expect(message).toBe(ERROR_MESSAGES.unexpected_error);
  });
});
