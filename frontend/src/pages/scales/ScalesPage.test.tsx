import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { aConnector, aScale } from "../../test/fixtures";
import { renderApp } from "../../test/renderApp";
import { server } from "../../test/server";

/** The connectors the API answers with; the page checks them for Primeiros passos. */
function serveConnectors(count: number) {
  server.use(
    http.get("/api/connectors", () =>
      HttpResponse.json(Array.from({ length: count }, (_, index) => aConnector({ id: index + 1 }))),
    ),
  );
}

describe("ScalesPage", () => {
  test("given scales in the API, when opening Escalas, then each one is listed", async () => {
    // Given
    serveConnectors(1);
    server.use(
      http.get("/api/scales", () =>
        HttpResponse.json([
          aScale({ id: 1, name: "Autoeficácia docente", description: "Escala de exemplo." }),
          aScale({ id: 2, name: "Satisfação no trabalho", item_language: "en" }),
        ]),
      ),
    );

    // When
    renderApp("/escalas");

    // Then
    const list = await screen.findByRole("list", { name: "Escalas cadastradas" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Autoeficácia docente");
    expect(rows[0]).toHaveTextContent("Escala de exemplo.");
    expect(rows[1]).toHaveTextContent("Itens em Inglês");
    expect(screen.queryByRole("heading", { name: "Primeiros passos" })).not.toBeInTheDocument();
  });

  test("given no scales, when opening Escalas, then the page says what to do first", async () => {
    // Given
    serveConnectors(1);
    server.use(http.get("/api/scales", () => HttpResponse.json([])));

    // When
    renderApp("/escalas");

    // Then
    expect(await screen.findByText(/Nenhuma escala cadastrada/)).toBeVisible();
    expect(screen.queryByRole("list", { name: "Escalas cadastradas" })).not.toBeInTheDocument();
    const start = screen.getByRole("region", { name: "Primeiros passos" });
    expect(within(start).getByText(/Cadastre um conector/)).toHaveTextContent("(feito)");
    expect(within(start).getByRole("link", { name: "Nova escala" })).toBeVisible();
    expect(within(start).queryByRole("link", { name: "Novo conector" })).not.toBeInTheDocument();
  });

  test("given the server is down, when opening Escalas, then an alert explains it in Portuguese", async () => {
    // Given
    serveConnectors(0);
    server.use(http.get("/api/scales", () => HttpResponse.error()));

    // When
    renderApp("/escalas");

    // Then
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível falar com o servidor",
    );
  });
});
