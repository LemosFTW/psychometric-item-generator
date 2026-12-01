import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { aConnector } from "../../test/fixtures";
import { renderApp } from "../../test/renderApp";
import { server } from "../../test/server";

describe("ConnectorsPage", () => {
  test("given connectors in the API, when opening Conectores, then provider names are in Portuguese and the default is marked", async () => {
    // Given
    server.use(
      http.get("/api/connectors", () =>
        HttpResponse.json([
          aConnector({ id: 1, name: "Modelo local", is_default: true }),
          aConnector({ id: 2, name: "Gemini", provider_type: "gemini", model: "gemini-3.8-flash" }),
        ]),
      ),
    );

    // When
    renderApp("/conectores");

    // Then
    const list = await screen.findByRole("list", { name: "Conectores cadastrados" });
    const [local, gemini] = within(list).getAllByRole("listitem");
    expect(local).toHaveTextContent("Compatível com OpenAI, modelo llama3");
    expect(local).toHaveTextContent("Conector padrão");
    expect(gemini).toHaveTextContent("Google Gemini, modelo gemini-3.8-flash");
    expect(gemini).not.toHaveTextContent("Conector padrão");
  });

  test("given no connectors, when opening Conectores, then the page asks to create one", async () => {
    // Given
    server.use(http.get("/api/connectors", () => HttpResponse.json([])));

    // When
    renderApp("/conectores");

    // Then
    expect(await screen.findByText(/Cadastre um conector para poder gerar itens/)).toBeVisible();
  });
});
