import "@fontsource-variable/atkinson-hyperlegible-next";
import "./styles/global.css";

import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";

import { createQueryClient } from "./app/queryClient";
import { routes } from "./app/routes";

const root = document.getElementById("root");
if (!root) {
  throw new Error("Element #root is missing from index.html");
}

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={createBrowserRouter(routes)} />
    </QueryClientProvider>
  </StrictMode>,
);
