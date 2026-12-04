import { matchRoutes } from "react-router-dom";

import { paths } from "./paths";
import { routes } from "./routes";

const EVERY_PATH = {
  home: paths.home,
  guide: paths.guide,
  scales: paths.scales,
  newScale: paths.newScale,
  scale: paths.scale(1),
  editScale: paths.editScale(1),
  scaleItems: paths.scaleItems(1),
  scaleItemsOfBatch: paths.scaleItems(1, { batchId: 3, status: "pending" }),
  newConstruct: paths.newConstruct(1),
  construct: paths.construct(1, 2),
  editConstruct: paths.editConstruct(1, 2),
  constructDefinition: paths.constructDefinition(1, 2),
  generate: paths.generate(1, 2),
  batch: paths.batch(1, 2, 3),
  compare: paths.compare(1, 2, 3, 4),
  connectors: paths.connectors,
  newConnector: paths.newConnector,
  editConnector: paths.editConnector(5),
};

describe("paths", () => {
  test.each(Object.entries(EVERY_PATH))(
    "given the %s address, when matching the routes, then a real page answers",
    (_name, address) => {
      // Given
      const pathname = address.split("?")[0] ?? address;

      // When
      const matched = matchRoutes(routes, pathname) ?? [];

      // Then: the catch-all route is the "page not found"
      expect(matched.length).toBeGreaterThan(0);
      expect(matched.at(-1)?.route.path).not.toBe("*");
    },
  );

  test("given a batch and a status, when building the items address, then the list opens filtered to them", () => {
    // Given / When
    const address = paths.scaleItems(1, { batchId: 3, status: "pending" });

    // Then
    expect(address).toBe("/escalas/1/itens?lote=3&situacao=pending");
  });
});
