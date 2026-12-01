import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";

import { server } from "./server";

// Requests that reached no declared answer during the current test.
const unhandledRequests: string[] = [];

beforeAll(() => {
  server.listen({
    // A request without a declared answer never reaches the network: MSW blocks it (the
    // page then shows a connection error) and the test is failed in afterEach below, so a
    // test cannot pass by accident while the page silently failed to load its data.
    onUnhandledFrame({ frame, defaults }) {
      const { request } = frame.data as { request?: Request };
      unhandledRequests.push(request ? `${request.method} ${request.url}` : "unknown request");
      defaults.error();
    },
  });
});

afterEach(() => {
  server.resetHandlers();
  cleanup();
  const found = unhandledRequests.splice(0);
  if (found.length > 0) {
    throw new Error(`Requests without a declared answer: ${found.join(", ")}`);
  }
});

afterAll(() => {
  server.close();
});
