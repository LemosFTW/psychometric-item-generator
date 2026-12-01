import { Navigate, type RouteObject } from "react-router-dom";

import { Layout } from "../components/Layout";
import { ConnectorsPage } from "../pages/ConnectorsPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { ScalesPage } from "../pages/ScalesPage";

/** Routes of the application. Paths are in Portuguese, as the rest of the interface. */
export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/escalas" replace /> },
      { path: "escalas", element: <ScalesPage /> },
      { path: "conectores", element: <ConnectorsPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
