import { http, HttpResponse } from "msw";

import { server } from "../test/server";
import { apiRequest, apiUrl } from "./client";
import { ApiError } from "./errors";

async function captureError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the request to fail");
}

describe("apiRequest", () => {
  test("given a body, when posting, then it is sent as JSON and the JSON answer returned", async () => {
    // Given
    let received: unknown;
    server.use(
      http.post("/api/scales", async ({ request }) => {
        received = await request.json();
        return HttpResponse.json({ id: 7 }, { status: 201 });
      }),
    );

    // When
    const answer = await apiRequest<{ id: number }>("/scales", {
      method: "POST",
      body: { name: "Escala" },
    });

    // Then
    expect(received).toEqual({ name: "Escala" });
    expect(answer).toEqual({ id: 7 });
  });

  test("given a service error, when requesting, then ApiError keeps code, detail and status", async () => {
    // Given
    server.use(
      http.get("/api/scales/9", () =>
        HttpResponse.json({ code: "scale_not_found", detail: "Scale not found." }, { status: 404 }),
      ),
    );

    // When
    const error = await captureError(apiRequest("/scales/9"));

    // Then
    expect([error.code, error.detail, error.status]).toEqual([
      "scale_not_found",
      "Scale not found.",
      404,
    ]);
  });

  test("given FastAPI's own validation answer, when requesting, then the code is validation_error", async () => {
    // Given: 422 from request validation has a list in detail and no code
    server.use(
      http.post("/api/scales", () =>
        HttpResponse.json({ detail: [{ loc: ["body", "name"] }] }, { status: 422 }),
      ),
    );

    // When
    const error = await captureError(apiRequest("/scales", { method: "POST", body: {} }));

    // Then
    expect(error.code).toBe("validation_error");
  });

  test("given no server, when requesting, then the code is network_error with status 0", async () => {
    // Given
    server.use(http.get("/api/scales", () => HttpResponse.error()));

    // When
    const error = await captureError(apiRequest("/scales"));

    // Then
    expect([error.code, error.status]).toEqual(["network_error", 0]);
  });

  test("given 204 No Content, when deleting, then nothing is returned", async () => {
    // Given
    server.use(http.delete("/api/scales/1", () => new HttpResponse(null, { status: 204 })));

    // When
    const answer = await apiRequest("/scales/1", { method: "DELETE" });

    // Then
    expect(answer).toBeUndefined();
  });
});

describe("query values", () => {
  test("given empty filter values, when listing, then only the set ones are sent", async () => {
    // Given
    let sentQuery = "";
    server.use(
      http.get("/api/scales/1/items", ({ request }) => {
        sentQuery = new URL(request.url).search;
        return HttpResponse.json([]);
      }),
    );

    // When
    await apiRequest("/scales/1/items", {
      query: { status: "approved", construct_id: 3, batch_id: undefined, text: "" },
    });

    // Then
    expect(sentQuery).toBe("?status=approved&construct_id=3");
  });

  test("given a path and query, when building a link, then it points under /api", () => {
    // Given
    const query = { format: "csv", scope: "all", extra: undefined };

    // When
    const url = apiUrl("/scales/1/export", query);

    // Then
    expect(url).toBe("/api/scales/1/export?format=csv&scope=all");
  });
});
