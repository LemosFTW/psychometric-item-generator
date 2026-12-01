import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The client calls the API at the relative path /api. In development Vite forwards those
// calls to the backend, so the browser sees a single origin (no CORS), as in production.
const backendUrl = process.env.BACKEND_URL ?? "http://localhost:8000";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { "/api": backendUrl },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: false,
    coverage: { include: ["src/**/*.{ts,tsx}"], exclude: ["src/api/schema.d.ts", "src/test/**"] },
  },
});
