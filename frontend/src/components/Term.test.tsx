import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { aConnector, aScale } from "../test/fixtures";
import { renderApp } from "../test/renderApp";
import { server } from "../test/server";

function serveScalesPage() {
  server.use(
    http.get("/api/scales", () => HttpResponse.json([aScale()])),
    http.get("/api/connectors", () => HttpResponse.json([aConnector()])),
  );
}

describe("Term and Guia", () => {
  test("given a concept on a page, when clicking its question mark, then its definition shows with a link to the guide", async () => {
    // Given
    serveScalesPage();
    const { user } = renderApp("/escalas");

    // When
    await user.click(await screen.findByRole("button", { name: "O que é escala?" }));

    // Then
    expect(screen.getByRole("note")).toHaveTextContent(
      /Instrumento formado por um conjunto de itens/,
    );
    expect(screen.getByRole("link", { name: "Ver no guia" })).toHaveAttribute(
      "href",
      "/guia#escala",
    );
  });

  test("given an open definition, when pressing Escape, then it closes", async () => {
    // Given
    serveScalesPage();
    const { user } = renderApp("/escalas");
    await user.click(await screen.findByRole("button", { name: "O que é escala?" }));

    // When
    await user.keyboard("{Escape}");

    // Then
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "O que é escala?" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  test("given the guide, when opening it, then it shows the steps in order and defines every concept", async () => {
    // When
    renderApp("/guia");

    // Then
    const steps = await screen.findAllByRole("heading", { level: 3 });
    expect(steps[0]).toHaveTextContent("Cadastre um conector");
    expect(steps.at(-1)).toHaveTextContent("Exporte para o painel de especialistas");
    expect(screen.getByText("Item invertido")).toBeVisible();
    expect(screen.getByText("Construto")).toBeVisible();
  });
});
