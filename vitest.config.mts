import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // `server-only` throws outside a React Server environment; unit tests run the modules directly.
      "server-only": fileURLToPath(new URL("./tests/unit/support/empty.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    include: ["tests/unit/**/*.spec.{ts,tsx}"],
    // Testing Library registers its own cleanup when test globals exist.
    globals: true,
    setupFiles: ["tests/unit/support/setup.ts"],
    restoreMocks: true,
  },
});

