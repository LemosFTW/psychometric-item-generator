import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { aConstruct, aScale } from "../../test/fixtures";
import { renderApp } from "../../test/renderApp";
import { server } from "../../test/server";

function serveScale(constructs = [aConstruct()]) {
  server.use(
    http.get("/api/scales/1", () => HttpResponse.json(aScale({ id: 1, name: "Escala A" }))),
    http.get("/api/scales/1/constructs", () => HttpResponse.json(constructs)),
  );
}

describe("scale screens", () => {
  test("given the new scale form, when filling and saving it, then the scale is created and opened", async () => {
    // Given
    let sent: unknown;
    server.use(
      http.post("/api/scales", async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(aScale({ id: 1, name: "Escala A" }), { status: 201 });
      }),
    );
    serveScale();
    const { user } = renderApp("/escalas/nova");

    // When
    await user.type(screen.getByLabelText("Nome"), "Escala A");
    await user.type(screen.getByLabelText("Objetivo"), "Medir algo.");
    await user.click(screen.getByRole("button", { name: "Salvar escala" }));

    // Then
    expect(await screen.findByRole("heading", { level: 1, name: "Escala A" })).toBeVisible();
    expect(sent).toEqual({
      name: "Escala A",
      description: "",
      objective: "Medir algo.",
      item_language: "pt-BR",
    });
  });

  test("given the new scale form, when choosing Outro as language, then the typed code is sent", async () => {
    // Given
    let sent: unknown;
    server.use(
      http.post("/api/scales", async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(aScale({ id: 1, name: "Escala A" }), { status: 201 });
      }),
    );
    serveScale();
    const { user } = renderApp("/escalas/nova");
    await user.type(screen.getByLabelText("Nome"), "Escala A");

    // When
    await user.selectOptions(screen.getByLabelText("Idioma dos itens"), "Outro");
    await user.type(screen.getByLabelText("Código do idioma"), "ca");
    await user.click(screen.getByRole("button", { name: "Salvar escala" }));

    // Then
    await screen.findByRole("heading", { level: 1, name: "Escala A" });
    expect(sent).toMatchObject({ item_language: "ca" });
  });

  test("given a scale in a language outside the list, when editing it, then Outro opens with its code", async () => {
    // Given
    server.use(
      http.get("/api/scales/1", () => HttpResponse.json(aScale({ id: 1, item_language: "ja" }))),
    );

    // When
    renderApp("/escalas/1/editar");

    // Then
    expect(await screen.findByLabelText("Código do idioma")).toHaveValue("ja");
    expect(screen.getByLabelText("Idioma dos itens")).toHaveDisplayValue("Outro");
  });

  test("given a scale, when deleting it, then the user confirms first and returns to the list", async () => {
    // Given
    let deleted = false;
    serveScale();
    server.use(
      http.delete("/api/scales/1", () => {
        deleted = true;
        return new HttpResponse(null, { status: 204 });
      }),
      http.get("/api/scales", () => HttpResponse.json([])),
      http.get("/api/connectors", () => HttpResponse.json([])),
    );
    const { user } = renderApp("/escalas/1");
    await user.click(await screen.findByRole("button", { name: "Excluir escala" }));

    // When
    const dialog = screen.getByRole("dialog", { name: "Excluir esta escala?" });
    expect(dialog).toHaveTextContent("construtos, lotes e itens");
    expect(deleted).toBe(false);
    await user.click(within(dialog).getByRole("button", { name: "Excluir escala" }));

    // Then
    expect(await screen.findByRole("heading", { level: 1, name: "Escalas" })).toBeVisible();
    expect(deleted).toBe(true);
  });

  test("given the export dialog, when choosing all items as CSV, then the download link asks for them", async () => {
    // Given
    serveScale();
    const { user } = renderApp("/escalas/1");
    await user.click(await screen.findByRole("button", { name: "Exportar" }));
    const dialog = screen.getByRole("dialog", { name: "Exportar itens" });

    // When
    await user.click(within(dialog).getByLabelText("Todos, com a situação de cada item"));
    await user.click(within(dialog).getByLabelText(/CSV/));

    // Then
    expect(within(dialog).getByRole("link", { name: "Baixar" })).toHaveAttribute(
      "href",
      "/api/scales/1/export?format=csv&scope=all",
    );
  });
});
