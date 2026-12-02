import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { renderApp } from "../test/renderApp";
import { server } from "../test/server";

describe("Layout", () => {
  beforeEach(() => {
    server.use(
      http.get("/api/scales", () => HttpResponse.json([])),
      http.get("/api/connectors", () => HttpResponse.json([])),
    );
  });

  test("given the app root, when it opens, then the home page explains the program and Início is marked", async () => {
    // Given / When
    renderApp("/");

    // Then
    expect(
      await screen.findByRole("heading", { level: 1, name: /Itens candidatos para a sua escala/ }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Escalas" })).not.toHaveAttribute("aria-current");
  });

  test("given the home page, when choosing Começar, then Escalas opens", async () => {
    // Given
    const { user } = renderApp("/");

    // When
    await user.click(screen.getByRole("link", { name: "Começar" }));

    // Then
    expect(await screen.findByRole("heading", { level: 1, name: "Escalas" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Escalas" })).toHaveAttribute("aria-current", "page");
  });

  test("given Escalas open, when choosing Conectores in the menu, then Conectores opens", async () => {
    // Given
    const { user } = renderApp("/escalas");

    // When
    await user.click(screen.getByRole("link", { name: "Conectores" }));

    // Then
    expect(await screen.findByRole("heading", { level: 1, name: "Conectores" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Conectores" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Escalas" })).not.toHaveAttribute("aria-current");
  });

  test("given an unknown address, when it opens, then a not-found page links back", () => {
    // Given / When
    renderApp("/nada-aqui");

    // Then
    expect(screen.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Ir para Escalas" })).toHaveAttribute(
      "href",
      "/escalas",
    );
  });
});
