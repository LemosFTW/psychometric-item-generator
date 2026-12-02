import "@fontsource-variable/atkinson-hyperlegible-next";
import "./styles/global.css";

import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";

import { createQueryClient } from "./app/queryClient";
import { routes } from "./app/routes";
import { currentLocale, htmlLang } from "./i18n/locale";

const root = document.getElementById("root");
if (!root) {
  throw new Error("Element #root is missing from index.html");
}

// The page starts in the language chosen last time in this browser.
document.documentElement.lang = htmlLang(currentLocale());

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={createBrowserRouter(routes)} />
    </QueryClientProvider>
  </StrictMode>,
);
