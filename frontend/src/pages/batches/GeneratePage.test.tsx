import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import type { Connector } from "../../api/types";
import { aBatch, aConnector, aConstruct } from "../../test/fixtures";
import { renderApp } from "../../test/renderApp";
import { server } from "../../test/server";

const LOCAL = aConnector({ id: 1, name: "Local", base_url: "http://localhost:11434/v1" });
const GEMINI = aConnector({
  id: 2,
  name: "Gemini",
  provider_type: "gemini",
  base_url: null,
  model: "gemini-3.8-flash",
  is_default: true,
});

function serveGeneration(connectors: Connector[], sent: unknown[]) {
  server.use(
    http.get("/api/scales/1/constructs/1", () => HttpResponse.json(aConstruct())),
    http.get("/api/scales/1", () => HttpResponse.json({ id: 1, name: "Escala" })),
    http.get("/api/connectors", () => HttpResponse.json(connectors)),
    http.post("/api/scales/1/constructs/1/batches", async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(aBatch({ status: "running" }), { status: 202 });
    }),
    http.get("/api/scales/1/constructs/1/batches", () =>
      HttpResponse.json([aBatch({ status: "running" })]),
    ),
  );
}

describe("GeneratePage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("given an external default connector, when generating the first time, then the user is warned before anything is sent", async () => {
    // Given
    const sent: unknown[] = [];
    serveGeneration([LOCAL, GEMINI], sent);
    const { user } = renderApp("/escalas/1/construtos/1/gerar");
    expect(await screen.findByLabelText("Conector")).toHaveValue("2");

    // When
    await user.click(screen.getByRole("button", { name: "Gerar" }));

    // Then
    const warning = screen.getByRole("dialog", { name: "Enviar os dados a um provedor externo?" });
    expect(warning).toHaveTextContent("Google Gemini");
    expect(warning).toHaveTextContent("Não inclua dados de participantes");
    expect(sent).toEqual([]);
    await user.click(within(warning).getByRole("button", { name: "Enviar e gerar" }));
    expect(await screen.findByText("Em andamento")).toBeVisible();
    expect(sent).toEqual([{ requested_count: 10, reversed_ratio: 0, connector_id: 2 }]);
  });

  test("given the warning was already accepted for a connector, when generating again, then it is not shown", async () => {
    // Given
    localStorage.setItem("external-send-acknowledged", "[2]");
    const sent: unknown[] = [];
    serveGeneration([GEMINI], sent);
    const { user } = renderApp("/escalas/1/construtos/1/gerar");

    // When
    await user.click(await screen.findByRole("button", { name: "Gerar" }));

    // Then
    expect(await screen.findByText("Em andamento")).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(sent).toHaveLength(1);
  });

  test("given a local model and a Likert format, when generating, then no warning and the format is sent", async () => {
    // Given
    const sent: unknown[] = [];
    serveGeneration([LOCAL], sent);
    const { user } = renderApp("/escalas/1/construtos/1/gerar");
    await user.selectOptions(await screen.findByLabelText("Formato de resposta"), "likert");
    await user.clear(screen.getByLabelText("Número de pontos"));
    await user.type(screen.getByLabelText("Número de pontos"), "7");
    await user.clear(screen.getByLabelText("Itens invertidos (%)"));
    await user.type(screen.getByLabelText("Itens invertidos (%)"), "20");

    // When
    await user.click(screen.getByRole("button", { name: "Gerar" }));

    // Then
    expect(await screen.findByText("Em andamento")).toBeVisible();
    expect(sent).toEqual([
      {
        requested_count: 10,
        reversed_ratio: 0.2,
        connector_id: 1,
        response_format: { type: "likert", points: 7 },
      },
    ]);
  });
});
