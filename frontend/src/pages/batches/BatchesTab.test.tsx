import { act, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import type { BatchSummary } from "../../api/types";
import { aBatch, aConstruct, aScale, anItem } from "../../test/fixtures";
import { renderApp } from "../../test/renderApp";
import { server } from "../../test/server";

function serveConstruct(batches: () => BatchSummary[]) {
  server.use(
    http.get("/api/scales/1", () => HttpResponse.json(aScale())),
    http.get("/api/scales/1/constructs/1", () => HttpResponse.json(aConstruct())),
    http.get("/api/scales/1/constructs/1/batches", () => HttpResponse.json(batches())),
  );
}

describe("BatchesTab", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("given a running batch, when the model finishes, then the history turns it into Concluído on its own", async () => {
    // Given
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let status: BatchSummary["status"] = "running";
    serveConstruct(() => [aBatch({ status, item_count: status === "running" ? 0 : 10 })]);
    renderApp("/escalas/1/construtos/1");
    expect(await screen.findByText("Em andamento")).toBeVisible();

    // When
    status = "completed";
    await act(() => vi.advanceTimersByTimeAsync(2000));

    // Then
    expect(await screen.findByText("Concluído, 10 itens")).toBeVisible();
  });

  test("given a failed and a short batch, when listing, then each reason is explained in Portuguese", async () => {
    // Given
    serveConstruct(() => [
      aBatch({ id: 2, status: "failed", error_code: "batch_invalid_response", item_count: 0 }),
      aBatch({ id: 1, status: "completed", item_count: 7, requested_count: 10 }),
    ]);

    // When
    renderApp("/escalas/1/construtos/1");

    // Then
    expect(await screen.findByText(/A resposta do modelo não pôde ser lida/)).toBeVisible();
    expect(screen.getByText(/O modelo devolveu 7 dos 10 itens pedidos/)).toBeVisible();
  });

  test("given two completed batches and a failed one, when choosing two to compare, then they open side by side", async () => {
    // Given
    serveConstruct(() => [
      aBatch({ id: 3, status: "failed", error_code: "connector_timeout", item_count: 0 }),
      aBatch({ id: 2, model_used: "gpt-4o-mini" }),
      aBatch({ id: 1, model_used: "llama3" }),
    ]);
    server.use(
      http.get("/api/scales/1/constructs/1/batches/compare", ({ request }) => {
        const query = new URL(request.url).searchParams;
        expect([query.get("first"), query.get("second")]).toEqual(["2", "1"]);
        return HttpResponse.json({
          first: {
            ...aBatch({ id: 2, model_used: "gpt-4o-mini" }),
            items: [anItem({ id: 5, code: "PL05" })],
          },
          second: { ...aBatch({ id: 1 }), items: [anItem({ id: 1, code: "PL01" })] },
        });
      }),
    );
    const { user } = renderApp("/escalas/1/construtos/1");
    const compare = await screen.findByRole("button", { name: "Comparar" });
    expect(screen.getByRole("checkbox", { name: "Comparar lote 3" })).toBeDisabled();

    // When
    await user.click(screen.getByRole("checkbox", { name: "Comparar lote 2" }));
    expect(compare).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: "Comparar lote 1" }));
    await user.click(compare);

    // Then
    expect(await screen.findByRole("heading", { name: "Comparar lotes" })).toBeVisible();
    const first = screen.getByRole("list", { name: "Itens do lote 2" });
    expect(within(first).getByText("PL05")).toBeVisible();
    expect(screen.getByRole("list", { name: "Itens do lote 1" })).toHaveTextContent("PL01");
    expect(screen.getAllByText(/modelo gpt-4o-mini/)[0]).toBeVisible();
  });
});
