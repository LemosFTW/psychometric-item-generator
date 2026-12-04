import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { aConstruct, aScale } from "../../test/fixtures";
import { renderApp } from "../../test/renderApp";
import { server } from "../../test/server";

describe("construct screens", () => {
  test("given the new construct form, when saving, then acronym, examples and referent are sent as the API expects", async () => {
    // Given
    let sent: unknown;
    server.use(
      http.post("/api/scales/1/constructs", async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(aConstruct(), { status: 201 });
      }),
      http.get("/api/scales/1", () => HttpResponse.json(aScale())),
      http.get("/api/scales/1/constructs", () => HttpResponse.json([aConstruct()])),
    );
    const { user } = renderApp("/escalas/1/construtos/novo");

    // When
    await user.type(screen.getByLabelText("Nome"), "Planejamento");
    await user.type(screen.getByLabelText("Sigla"), "pl");
    await user.type(screen.getByLabelText("Definição"), "Crença na capacidade de planejar.");
    await user.type(
      screen.getByLabelText("Exemplos de referência"),
      "Sei planejar.{Enter}{Enter}Organizo aulas.",
    );
    await user.selectOptions(screen.getByLabelText("A quem os itens se referem"), "Outro");
    await user.type(screen.getByLabelText("Outro referente"), "equipe docente");
    await user.click(screen.getByRole("button", { name: "Salvar construto" }));

    // Then
    expect(await screen.findByRole("heading", { level: 2, name: "Construtos" })).toBeVisible();
    expect(sent).toEqual({
      name: "Planejamento",
      acronym: "PL",
      definition: "Crença na capacidade de planejar.",
      reference_examples: ["Sei planejar.", "Organizo aulas."],
      item_referent: "equipe docente",
    });
  });

  test("given an acronym already used, when saving, then the reason is shown in Portuguese", async () => {
    // Given
    server.use(
      http.post("/api/scales/1/constructs", () =>
        HttpResponse.json(
          { code: "construct_acronym_taken", detail: "Another construct uses PL." },
          { status: 409 },
        ),
      ),
    );
    const { user } = renderApp("/escalas/1/construtos/novo");
    await user.type(screen.getByLabelText("Nome"), "Planejamento");
    await user.type(screen.getByLabelText("Sigla"), "PL");

    // When
    await user.click(screen.getByRole("button", { name: "Salvar construto" }));

    // Then
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Já existe outro construto com essa sigla nesta escala.",
    );
  });

  test("given a construct without definition, when opening it, then Gerar itens is disabled with the reason", async () => {
    // Given
    server.use(
      http.get("/api/scales/1", () => HttpResponse.json(aScale())),
      http.get("/api/scales/1/constructs/1", () =>
        HttpResponse.json(aConstruct({ definition: null, accepts_batches: false })),
      ),
      http.get("/api/scales/1/constructs/1/batches", () => HttpResponse.json([])),
    );

    // When
    renderApp("/escalas/1/construtos/1");

    // Then
    const generate = await screen.findByRole("button", { name: "Gerar itens" });
    expect(generate).toBeDisabled();
    expect(generate).toHaveAccessibleDescription(/ainda não tem definição/);
  });

  test("given constructs with and without definition, when listing them, then each shows its next step", async () => {
    // Given
    server.use(
      http.get("/api/scales/1", () => HttpResponse.json(aScale())),
      http.get("/api/scales/1/constructs", () =>
        HttpResponse.json([
          aConstruct(),
          aConstruct({
            id: 2,
            name: "Engajamento",
            acronym: "EN",
            definition: null,
            accepts_batches: false,
          }),
        ]),
      ),
    );

    // When
    renderApp("/escalas/1");

    // Then
    const generate = await screen.findByRole("link", {
      name: "Gerar itens para este construto: PL – Autoeficácia no planejamento",
    });
    expect(generate).toHaveAttribute("href", "/escalas/1/construtos/1/gerar");
    const fill = screen.getByRole("link", { name: "Preencher a definição: EN – Engajamento" });
    expect(fill).toHaveAttribute("href", "/escalas/1/construtos/2/editar");
    expect(screen.queryByRole("link", { name: /Gerar itens para este construto: EN/ })).toBeNull();
  });
});
