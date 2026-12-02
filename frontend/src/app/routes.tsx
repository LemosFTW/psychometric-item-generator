import type { RouteObject } from "react-router-dom";

import { Layout } from "../components/Layout";
import { BatchesTab } from "../pages/batches/BatchesTab";
import { BatchPage } from "../pages/batches/BatchPage";
import { ComparePage } from "../pages/batches/ComparePage";
import { GeneratePage } from "../pages/batches/GeneratePage";
import { ConnectorCreatePage, ConnectorEditPage } from "../pages/connectors/ConnectorFormPages";
import { ConnectorsPage } from "../pages/connectors/ConnectorsPage";
import { ConstructCreatePage, ConstructEditPage } from "../pages/constructs/ConstructFormPages";
import { ConstructPage } from "../pages/constructs/ConstructPage";
import { ConstructsTab } from "../pages/constructs/ConstructsTab";
import { DefinitionTab } from "../pages/constructs/DefinitionTab";
import { GuidePage } from "../pages/guide/GuidePage";
import { HomePage } from "../pages/home/HomePage";
import { ItemsTab } from "../pages/items/ItemsTab";
import { NotFoundPage } from "../pages/NotFoundPage";
import { ScaleCreatePage, ScaleEditPage } from "../pages/scales/ScaleFormPages";
import { ScalePage } from "../pages/scales/ScalePage";
import { ScalesPage } from "../pages/scales/ScalesPage";

const construct = "escalas/:scaleId/construtos/:constructId";

/** Routes of the application. Paths are in Portuguese, as the rest of the interface. */
export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "escalas", element: <ScalesPage /> },
      { path: "escalas/nova", element: <ScaleCreatePage /> },
      {
        path: "escalas/:scaleId",
        element: <ScalePage />,
        children: [
          { index: true, element: <ConstructsTab /> },
          { path: "itens", element: <ItemsTab /> },
        ],
      },
      { path: "escalas/:scaleId/editar", element: <ScaleEditPage /> },
      { path: "escalas/:scaleId/construtos/novo", element: <ConstructCreatePage /> },
      {
        path: construct,
        element: <ConstructPage />,
        children: [
          { index: true, element: <BatchesTab /> },
          { path: "definicao", element: <DefinitionTab /> },
        ],
      },
      { path: `${construct}/editar`, element: <ConstructEditPage /> },
      { path: `${construct}/gerar`, element: <GeneratePage /> },
      { path: `${construct}/lotes/:batchId`, element: <BatchPage /> },
      { path: `${construct}/comparar`, element: <ComparePage /> },
      { path: "conectores", element: <ConnectorsPage /> },
      { path: "conectores/novo", element: <ConnectorCreatePage /> },
      { path: "conectores/:connectorId/editar", element: <ConnectorEditPage /> },
      { path: "guia", element: <GuidePage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
