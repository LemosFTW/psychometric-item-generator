import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { aBatch, aConstruct, aScale, anItem } from "../../test/fixtures";
import { renderApp } from "../../test/renderApp";
import { server } from "../../test/server";

describe("BatchPage", () => {
  test("given a batch opened for review, when changing a filter in Itens, then the link back still leads to the batch", async () => {
    // Given
    server.use(
      http.get("/api/scales/1", () => HttpResponse.json(aScale())),
      http.get("/api/scales/1/constructs", () => HttpResponse.json([aConstruct()])),
      http.get("/api/scales/1/constructs/1", () => HttpResponse.json(aConstruct())),
      http.get("/api/scales/1/constructs/1/batches/3", () =>
        HttpResponse.json({ ...aBatch({ id: 3 }), items: [] }),
      ),
      http.get("/api/scales/1/items", () =>
        HttpResponse.json([anItem({ id: 1, code: "PL01", batch_id: 3 })]),
      ),
    );
    const { user } = renderApp("/escalas/1/construtos/1/lotes/3");
    await user.click(await screen.findByRole("link", { name: "Revisar itens deste lote" }));
    await screen.findByText("PL01");

    // When
    const statusFilter = screen.getByRole("group", { name: "Filtrar por situação" });
    await user.click(within(statusFilter).getByRole("button", { name: /Pendente/ }));
    await user.click(screen.getByRole("link", { name: "Voltar para o lote 3" }));

    // Then
    expect(await screen.findByRole("heading", { name: "Lote 3" })).toBeVisible();
  });
});
