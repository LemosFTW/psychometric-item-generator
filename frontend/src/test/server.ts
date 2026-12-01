import { setupServer } from "msw/node";

/**
 * Stand-in for the API during tests. Each test declares the answers it needs with
 * `server.use(...)`; any request without a declared answer fails the test.
 */
export const server = setupServer();
