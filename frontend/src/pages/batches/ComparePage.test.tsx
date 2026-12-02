import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import type { Item, ItemUpdate } from "../../api/types";
import { aBatch, aConstruct, aScale, anItem } from "../../test/fixtures";
import { renderApp } from "../../test/renderApp";
import { server } from "../../test/server";

const COMPARE_URL = "/escalas/1/construtos/1/comparar?primeiro=1&segundo=2";

/**
 * Two batches whose items can be changed with PATCH; the comparison is rebuilt from the
 * current items on every request, and every PATCH body is recorded.
 */
function serveComparison(firstItems: Item[], secondItems: Item[]) {
  const items = new Map([...firstItems, ...secondItems].map((item) => [item.id, item]));
  const patches: ItemUpdate[] = [];
  const inBatch = (batchId: number) =>
    [...items.values()].filter((item) => item.batch_id === batchId);
  server.use(
    http.get("/api/scales/1", () => HttpResponse.json(aScale())),
    http.get("/api/scales/1/constructs/1", () => HttpResponse.json(aConstruct())),
    http.get("/api/scales/1/constructs/1/batches/compare", () =>
      HttpResponse.json({
        first: { ...aBatch({ id: 1 }), items: inBatch(1) },
        second: { ...aBatch({ id: 2 }), items: inBatch(2) },
      }),
    ),
    http.patch("/api/scales/1/items/:itemId", async ({ params, request }) => {
      const changes = (await request.json()) as ItemUpdate;
      patches.push(changes);
      const current = items.get(Number(params.itemId));
      if (!current) {
        return HttpResponse.json({ code: "item_not_found", detail: "" }, { status: 404 });
      }
      const original =
        changes.duplicate_of_id === undefined ? undefined : items.get(changes.duplicate_of_id ?? 0);
      const updated: Item = {
        ...current,
        ...(changes.duplicate_of_id !== undefined
          ? { duplicate_of_id: original?.id ?? null, duplicate_of_code: original?.code ?? null }
          : {}),
        ...(changes.status ? { status: changes.status } : {}),
      };
      items.set(updated.id, updated);
      return HttpResponse.json(updated);
    }),
  );
  return { patches };
}

function line(code: string): HTMLElement {
  const found = screen.getByText(code).closest("li");
  if (!found) {
    throw new Error(`no line for ${code}`);
  }
  return found;
}

describe("ComparePage", () => {
  test("given items repeated across batches, when pairing one with its original, then both sides show the link", async () => {
    // Given
    const { patches } = serveComparison(
      [anItem({ id: 1, code: "PL01", batch_id: 1 })],
      [anItem({ id: 2, code: "PL02", batch_id: 2, text: "Planejo aulas híbridas." })],
    );
    const { user } = renderApp(COMPARE_URL);
    await screen.findByText("PL02");

    // When
    await user.click(within(line("PL02")).getByRole("button", { expanded: false }));
    await user.click(within(line("PL02")).getByRole("button", { name: "Marcar como duplicado" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Escolha na outra coluna o item que PL02 repete.",
    );
    await user.click(within(line("PL01")).getByRole("button", { name: "É o original de PL02" }));

    // Then
    expect(await within(line("PL02")).findByText("Duplicado de PL01")).toBeVisible();
    expect(within(line("PL01")).getByText("Repetido em PL02")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(
      "1 item marcado como duplicado entre os dois lotes.",
    );
    expect(patches).toEqual([{ duplicate_of_id: 1 }]);
  });

  test("given a pairing in progress, when pressing Escape, then nothing is marked and no original is offered", async () => {
    // Given
    const { patches } = serveComparison(
      [anItem({ id: 1, code: "PL01", batch_id: 1 })],
      [anItem({ id: 2, code: "PL02", batch_id: 2 })],
    );
    const { user } = renderApp(COMPARE_URL);
    await screen.findByText("PL02");
    await user.click(within(line("PL02")).getByRole("button", { expanded: false }));
    await user.click(within(line("PL02")).getByRole("button", { name: "Marcar como duplicado" }));

    // When
    await user.keyboard("{Escape}");

    // Then
    expect(screen.queryByRole("button", { name: /É o original/ })).not.toBeInTheDocument();
    expect(patches).toEqual([]);
  });

  test("given a duplicate, when discarding it from the comparison, then only the status is sent", async () => {
    // Given
    const { patches } = serveComparison(
      [anItem({ id: 1, code: "PL01", batch_id: 1 })],
      [
        anItem({
          id: 2,
          code: "PL02",
          batch_id: 2,
          duplicate_of_id: 1,
          duplicate_of_code: "PL01",
        }),
      ],
    );
    const { user } = renderApp(COMPARE_URL);
    await screen.findByText("PL02");

    // When
    await user.click(within(line("PL02")).getByRole("button", { expanded: false }));
    await user.click(within(line("PL02")).getByRole("button", { name: "Descartar" }));

    // Then
    expect(await within(line("PL02")).findByText(/Descartado/)).toBeInTheDocument();
    expect(patches).toEqual([{ status: "discarded" }]);
  });
  test("given a duplicate inside one batch, when comparing, then it is not counted as a pair across batches", async () => {
    // Given
    serveComparison(
      [
        anItem({ id: 1, code: "PL01", batch_id: 1 }),
        anItem({ id: 2, code: "PL02", batch_id: 1, duplicate_of_id: 1, duplicate_of_code: "PL01" }),
      ],
      [anItem({ id: 3, code: "PL03", batch_id: 2 })],
    );

    // When
    renderApp(COMPARE_URL);
    await screen.findByText("PL03");

    // Then
    expect(screen.getByRole("status")).toHaveTextContent(
      "Nenhum item marcado como duplicado entre os dois lotes.",
    );
    expect(within(line("PL02")).getByText("Duplicado de PL01")).toBeVisible();
  });
});
