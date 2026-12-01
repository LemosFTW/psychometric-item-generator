import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import type { Item, ItemUpdate } from "../../api/types";
import { aConstruct, aScale, anItem } from "../../test/fixtures";
import { renderApp } from "../../test/renderApp";
import { server } from "../../test/server";

const PLANNING = aConstruct({ id: 1, acronym: "PL", name: "Planejamento" });
const ENGAGEMENT = aConstruct({ id: 2, acronym: "EN", name: "Engajamento" });

/**
 * A small in-memory API for the review screen: items can be listed with filters and
 * changed with PATCH, and every PATCH body is recorded.
 */
function serveReview(initial: Item[]) {
  const items = new Map(initial.map((item) => [item.id, item]));
  const patches: ItemUpdate[] = [];
  const listQueries: string[] = [];
  server.use(
    http.get("/api/scales/1", () => HttpResponse.json(aScale())),
    http.get("/api/scales/1/constructs", () => HttpResponse.json([PLANNING, ENGAGEMENT])),
    http.get("/api/scales/1/items", ({ request }) => {
      const query = new URL(request.url).searchParams;
      listQueries.push(query.toString());
      const batchId = query.get("batch_id");
      const status = query.get("status");
      return HttpResponse.json(
        [...items.values()].filter(
          (item) =>
            (batchId === null || item.batch_id === Number(batchId)) &&
            (status === null || item.status === status),
        ),
      );
    }),
    http.patch("/api/scales/1/items/:itemId", async ({ params, request }) => {
      const changes = (await request.json()) as ItemUpdate;
      patches.push(changes);
      const current = items.get(Number(params.itemId));
      if (!current) {
        return HttpResponse.json({ code: "item_not_found", detail: "" }, { status: 404 });
      }
      const original = changes.duplicate_of_id ? items.get(changes.duplicate_of_id) : undefined;
      const updated: Item = {
        ...current,
        ...(changes.text ? { text: changes.text, is_edited: true } : {}),
        ...(changes.status ? { status: changes.status } : {}),
        ...(changes.construct_id ? { construct_id: changes.construct_id } : {}),
        ...(original ? { duplicate_of_id: original.id, duplicate_of_code: original.code } : {}),
      };
      items.set(updated.id, updated);
      return HttpResponse.json(updated);
    }),
  );
  return { patches, listQueries };
}

function row(code: string): HTMLElement {
  const line = screen.getByText(code).closest("li");
  if (!line) {
    throw new Error(`no row for ${code}`);
  }
  return line;
}

describe("ItemsTab", () => {
  test("given a pending item, when approving it, then its status changes and only the status is sent", async () => {
    // Given
    const { patches } = serveReview([anItem({ id: 1, code: "PL01" })]);
    const { user } = renderApp("/escalas/1/itens");
    await screen.findByText("PL01");

    // When
    await user.click(within(row("PL01")).getByRole("button", { name: "Aprovar" }));

    // Then
    expect(
      await within(row("PL01")).findByRole("button", { name: "Voltar para pendente" }),
    ).toBeVisible();
    expect(row("PL01")).toHaveTextContent("Aprovado");
    expect(patches).toEqual([{ status: "approved" }]);
  });

  test("given an approved item, when editing its text, then the new text is saved and the original is kept", async () => {
    // Given
    const { patches } = serveReview([anItem({ id: 1, code: "PL01", status: "approved" })]);
    const { user } = renderApp("/escalas/1/itens");
    await screen.findByText("PL01");

    // When
    await user.click(within(row("PL01")).getByRole("button", { name: "Editar" }));
    const editor = screen.getByLabelText("Texto do item PL01");
    await user.clear(editor);
    await user.type(editor, "Planejo aulas híbridas com segurança.");
    await user.click(screen.getByRole("button", { name: "Salvar texto" }));

    // Then
    expect(await screen.findByText(/Planejo aulas híbridas com segurança/)).toBeVisible();
    expect(row("PL01")).toHaveTextContent("Editado");
    expect(row("PL01")).toHaveTextContent("Aprovado");
    expect(patches).toEqual([{ text: "Planejo aulas híbridas com segurança." }]);
  });

  test("given items of the scale, when marking one as duplicate, then only items that are not duplicates are offered", async () => {
    // Given
    const { patches } = serveReview([
      anItem({ id: 1, code: "PL01" }),
      anItem({ id: 2, code: "PL02", text: "Outro item." }),
      anItem({ id: 3, code: "PL03", duplicate_of_id: 1, duplicate_of_code: "PL01" }),
    ]);
    const { user } = renderApp("/escalas/1/itens");
    await screen.findByText("PL02");

    // When
    await user.click(within(row("PL02")).getByRole("button", { name: "Marcar como duplicado" }));
    const dialog = screen.getByRole("dialog", { name: "Marcar PL02 como duplicado" });
    const options = within(within(dialog).getByLabelText("Item original")).getAllByRole("option");
    await user.click(within(dialog).getByRole("button", { name: "Marcar como duplicado" }));

    // Then
    expect(options.map((option) => option.textContent)).toEqual([
      "PL01: Consigo planejar uma aula híbrida.",
    ]);
    expect(await within(row("PL02")).findByText("Duplicado de PL01")).toBeVisible();
    expect(patches).toEqual([{ duplicate_of_id: 1 }]);
  });

  test("given an item, when moving it to another construct, then the construct id is sent and the code kept", async () => {
    // Given
    const { patches } = serveReview([anItem({ id: 1, code: "PL01" })]);
    const { user } = renderApp("/escalas/1/itens");
    await screen.findByText("PL01");

    // When
    await user.click(within(row("PL01")).getByRole("button", { name: "Mover para construto" }));
    const dialog = screen.getByRole("dialog", { name: "Mover PL01 para outro construto" });
    await user.click(within(dialog).getByRole("button", { name: "Mover" }));

    // Then
    expect(await within(row("PL01")).findByText("EN")).toBeVisible();
    expect(patches).toEqual([{ construct_id: 2 }]);
  });

  test("given a link to one batch, when opening Itens, then the list is filtered by that batch", async () => {
    // Given
    const { listQueries } = serveReview([
      anItem({ id: 1, code: "PL01", batch_id: 3 }),
      anItem({ id: 2, code: "PL02", batch_id: 4 }),
    ]);

    // When
    renderApp("/escalas/1/itens?lote=3");

    // Then
    expect(await screen.findByText("PL01")).toBeVisible();
    expect(screen.queryByText("PL02")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Lote")).toHaveValue("3");
    expect(listQueries).toContain("batch_id=3");
  });
});
