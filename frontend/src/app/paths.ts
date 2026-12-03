/**
 * Addresses of the pages, built in one place so a link never drifts from the routes in
 * routes.tsx (paths.test.ts checks that every address here opens a real page). Paths are in
 * Portuguese, as the rest of the interface.
 */

const scale = (scaleId: number) => `/escalas/${scaleId}`;
const construct = (scaleId: number, constructId: number) =>
  `${scale(scaleId)}/construtos/${constructId}`;

export const paths = {
  home: "/",
  guide: "/guia",

  scales: "/escalas",
  newScale: "/escalas/nova",
  scale,
  editScale: (scaleId: number) => `${scale(scaleId)}/editar`,
  /** Aba Itens; with a batch, the list opens filtered to that batch. */
  scaleItems: (scaleId: number, batchId?: number) =>
    `${scale(scaleId)}/itens${batchId === undefined ? "" : `?lote=${batchId}`}`,

  newConstruct: (scaleId: number) => `${scale(scaleId)}/construtos/novo`,
  construct,
  editConstruct: (scaleId: number, constructId: number) =>
    `${construct(scaleId, constructId)}/editar`,
  constructDefinition: (scaleId: number, constructId: number) =>
    `${construct(scaleId, constructId)}/definicao`,
  generate: (scaleId: number, constructId: number) => `${construct(scaleId, constructId)}/gerar`,
  batch: (scaleId: number, constructId: number, batchId: number) =>
    `${construct(scaleId, constructId)}/lotes/${batchId}`,
  compare: (scaleId: number, constructId: number, first: number, second: number) =>
    `${construct(scaleId, constructId)}/comparar?primeiro=${first}&segundo=${second}`,

  connectors: "/conectores",
  newConnector: "/conectores/novo",
  editConnector: (connectorId: number) => `/conectores/${connectorId}/editar`,
};
