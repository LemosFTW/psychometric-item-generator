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

function nth<T>(list: T[], index: number): T {
  const value = list[index];
  if (value === undefined) {
    throw new Error(`no element at ${index}`);
  }
  return value;
}

/** Click an item's text, which opens its actions. */
async function openItem(user: ReturnType<typeof renderApp>["user"], code: string) {
  await user.click(within(row(code)).getByRole("button", { expanded: false }));
}

describe("ItemsTab", () => {
  test("given a pending item, when approving it, then its status changes and only the status is sent", async () => {
    // Given
    const { patches } = serveReview([anItem({ id: 1, code: "PL01" })]);
    const { user } = renderApp("/escalas/1/itens");
    await screen.findByText("PL01");

    // When
    await openItem(user, "PL01");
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
    await openItem(user, "PL01");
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
    await openItem(user, "PL02");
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
    await openItem(user, "PL01");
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
  test("given items of two batches, when switching to the table, then every item shows the export columns", async () => {
    // Given
    serveReview([
      anItem({ id: 1, code: "PL01", batch_id: 1 }),
      anItem({
        id: 2,
        code: "EN01",
        construct_id: 2,
        batch_id: 2,
        is_reversed: true,
        status: "approved",
        response_format: { type: "likert", points: 5 },
      }),
    ]);
    const { user } = renderApp("/escalas/1/itens");
    await screen.findByText("PL01");

    // When
    await user.click(screen.getByRole("button", { name: "Tabela" }));

    // Then
    const table = await screen.findByRole("table", { name: "Itens da escala" });
    const rows = within(table).getAllByRole("row");
    expect(
      within(nth(rows, 0))
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Código", "Construto", "Texto", "Invertido", "Formato", "Lote", "Situação"]);
    expect(nth(rows, 2)).toHaveTextContent(
      /EN01.*EN.*Sim.*Likert de concordância, 5 pontos.*2.*Aprovado/,
    );
    expect(screen.getByRole("button", { name: "Tabela" })).toHaveAttribute("aria-pressed", "true");
  });

  test("given the table, when clicking a column twice, then rows are sorted by it descending", async () => {
    // Given
    serveReview([
      anItem({ id: 1, code: "PL01" }),
      anItem({ id: 2, code: "PL10" }),
      anItem({ id: 3, code: "PL02" }),
    ]);
    const { user } = renderApp("/escalas/1/itens?visao=tabela");
    const table = await screen.findByRole("table", { name: "Itens da escala" });
    const codes = () =>
      within(table)
        .getAllByRole("row")
        .slice(1)
        .map((line) => nth(within(line).getAllByRole("cell"), 0).textContent);

    // When
    await user.click(within(table).getByRole("button", { name: /Código/ }));
    const ascending = codes();
    await user.click(within(table).getByRole("button", { name: /Código/ }));

    // Then
    expect(ascending).toEqual(["PL01", "PL02", "PL10"]);
    expect(codes()).toEqual(["PL10", "PL02", "PL01"]);
    expect(within(table).getByRole("columnheader", { name: /Código/ })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
  });
  test("given the review list, when it opens, then no item shows its actions until clicked", async () => {
    // Given
    serveReview([anItem({ id: 1, code: "PL01" }), anItem({ id: 2, code: "PL02" })]);
    const { user } = renderApp("/escalas/1/itens");
    await screen.findByText("PL02");
    expect(screen.queryByRole("button", { name: "Aprovar" })).not.toBeInTheDocument();

    // When
    await openItem(user, "PL02");

    // Then
    expect(screen.getAllByRole("button", { name: "Aprovar" })).toHaveLength(1);
    expect(within(row("PL02")).getByRole("button", { name: "Aprovar" })).toBeVisible();
  });

  test("given pending items, when reviewing with the keyboard, then each decision is sent and the next item opens", async () => {
    // Given
    const { patches } = serveReview([
      anItem({ id: 1, code: "PL01" }),
      anItem({ id: 2, code: "PL02", text: "Outro item." }),
    ]);
    const { user } = renderApp("/escalas/1/itens");
    await screen.findByText("PL02");

    // When
    await user.keyboard("{ArrowDown}");
    await user.keyboard("a");
    await within(row("PL02")).findByRole("button", { name: "Aprovar" });
    await user.keyboard("d");

    // Then
    expect(
      await within(row("PL02")).findByRole("button", { name: "Voltar para pendente" }),
    ).toBeVisible();
    expect(row("PL01")).toHaveTextContent("Aprovado");
    expect(row("PL02")).toHaveTextContent("Descartado");
    expect(patches).toEqual([{ status: "approved" }, { status: "discarded" }]);
  });

  test("given an open item, when typing its new text, then the shortcut letters are not taken as decisions", async () => {
    // Given
    const { patches } = serveReview([anItem({ id: 1, code: "PL01" })]);
    const { user } = renderApp("/escalas/1/itens");
    await screen.findByText("PL01");
    await openItem(user, "PL01");

    // When
    await user.keyboard("e");
    const editor = screen.getByLabelText("Texto do item PL01");
    await user.clear(editor);
    await user.type(editor, "Ad");

    // Then
    expect(editor).toHaveValue("Ad");
    expect(patches).toEqual([]);
  });
  test("given items in every status, when choosing a status in the summary, then only those items are listed", async () => {
    // Given
    serveReview([
      anItem({ id: 1, code: "PL01" }),
      anItem({ id: 2, code: "PL02", status: "approved" }),
      anItem({ id: 3, code: "PL03", status: "approved" }),
      anItem({ id: 4, code: "PL04", status: "discarded" }),
    ]);
    const { user } = renderApp("/escalas/1/itens");
    await screen.findByText("PL04");
    const summary = screen.getByRole("group", { name: "Filtrar por situação" });

    // When
    await user.click(within(summary).getByRole("button", { name: "Aprovado 2" }));

    // Then
    expect(within(summary).getByRole("button", { name: "Aprovado 2" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("PL02")).toBeVisible();
    expect(screen.getByText("PL03")).toBeVisible();
    expect(screen.queryByText("PL01")).not.toBeInTheDocument();
    expect(screen.queryByText("PL04")).not.toBeInTheDocument();
  });
});
