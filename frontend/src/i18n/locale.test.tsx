import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { aConnector } from "../test/fixtures";
import { renderApp } from "../test/renderApp";
import { server } from "../test/server";

function serveEmptyScales() {
  server.use(
    http.get("/api/scales", () => HttpResponse.json([])),
    http.get("/api/connectors", () => HttpResponse.json([aConnector()])),
  );
}

describe("interface language", () => {
  test("given a first visit, when the app opens, then it is in Portuguese", async () => {
    // Given / When
    serveEmptyScales();
    renderApp("/escalas");

    // Then
    expect(await screen.findByRole("heading", { level: 1, name: "Escalas" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Português" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("given the scales page, when choosing English, then menu, page and html lang switch", async () => {
    // Given
    serveEmptyScales();
    const { user } = renderApp("/escalas");
    await screen.findByRole("heading", { level: 1, name: "Escalas" });

    // When
    await user.click(screen.getByRole("button", { name: "English" }));

    // Then
    expect(screen.getByRole("heading", { level: 1, name: "Scales" })).toBeVisible();
    const menu = screen.getByRole("navigation", { name: "Main menu" });
    expect(within(menu).getByRole("link", { name: "Connectors" })).toBeVisible();
    expect(screen.getByText(/No scales yet/)).toBeVisible();
    expect(document.documentElement.lang).toBe("en");
  });

  test("given English was chosen before, when the app opens again, then it stays in English", async () => {
    // Given
    serveEmptyScales();
    const first = renderApp("/escalas");
    await first.user.click(await screen.findByRole("button", { name: "English" }));
    first.unmount();

    // When
    renderApp("/escalas");

    // Then
    expect(await screen.findByRole("heading", { level: 1, name: "Scales" })).toBeVisible();
  });

  test("given English, when a request fails, then the error is explained in English", async () => {
    // Given
    server.use(
      http.get("/api/scales", () => HttpResponse.error()),
      http.get("/api/connectors", () => HttpResponse.json([])),
    );
    const { user } = renderApp("/guia");

    // When
    await user.click(screen.getByRole("button", { name: "English" }));
    await user.click(screen.getByRole("link", { name: "Scales" }));

    // Then
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not reach the server");
  });
});
