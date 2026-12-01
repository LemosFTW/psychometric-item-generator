import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { aConnector, PROVIDERS } from "../../test/fixtures";
import { renderApp } from "../../test/renderApp";
import { server } from "../../test/server";

describe("connector screens", () => {
  beforeEach(() => {
    server.use(http.get("/api/connectors/providers", () => HttpResponse.json(PROVIDERS)));
  });

  test("given Anthropic, when filling the form, then the key is required and temperature is not offered", async () => {
    // Given
    const { user } = renderApp("/conectores/novo");
    const provider = await screen.findByLabelText("Tipo de provedor");
    expect(screen.getByLabelText("Temperatura")).toBeVisible();

    // When
    await user.selectOptions(provider, "anthropic");

    // Then
    expect(screen.queryByLabelText("Temperatura")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Chave de API")).toBeRequired();
    expect(screen.getByLabelText("Endereço do serviço")).toHaveAttribute(
      "placeholder",
      "https://api.anthropic.com",
    );
  });

  test("given unsaved data, when testing the connection and the key is refused, then the reason and the provider's message are shown", async () => {
    // Given
    let tested: unknown;
    server.use(
      http.post("/api/connectors/test", async ({ request }) => {
        tested = await request.json();
        return HttpResponse.json({
          success: false,
          code: "connector_auth_failed",
          detail: "Incorrect API key provided.",
        });
      }),
    );
    const { user } = renderApp("/conectores/novo");
    await user.type(await screen.findByLabelText("Nome"), "OpenAI");
    await user.type(screen.getByLabelText("Modelo"), "gpt-4o-mini");
    await user.type(screen.getByLabelText("Chave de API"), "sk-wrong");

    // When
    await user.click(screen.getByRole("button", { name: "Testar conexão" }));

    // Then
    const result = await screen.findByText(/O provedor recusou a chave de API/);
    expect(result.closest("[role=status]")).toHaveTextContent(
      "Resposta do provedor: Incorrect API key provided.",
    );
    expect(tested).toMatchObject({ provider_type: "openai_compatible", api_key: "sk-wrong" });
  });

  test("given two connectors, when setting the second as default, then the server is asked and the list shows it", async () => {
    // Given
    let defaultId = 1;
    server.use(
      http.get("/api/connectors", () =>
        HttpResponse.json([
          aConnector({ id: 1, name: "Local", is_default: defaultId === 1 }),
          aConnector({
            id: 2,
            name: "Gemini",
            provider_type: "gemini",
            is_default: defaultId === 2,
          }),
        ]),
      ),
      http.post("/api/connectors/2/default", () => {
        defaultId = 2;
        return HttpResponse.json(aConnector({ id: 2, is_default: true }));
      }),
    );
    const { user } = renderApp("/conectores");
    const gemini = (await screen.findByText("Gemini")).closest("li");
    if (!gemini) {
      throw new Error("no Gemini row");
    }

    // When
    await user.click(within(gemini).getByRole("button", { name: "Definir como padrão" }));

    // Then
    expect(await within(gemini).findByText("Conector padrão")).toBeVisible();
    expect(defaultId).toBe(2);
  });
});
