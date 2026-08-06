import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // The `@/*` alias points at the shared component package (`@nimbus/ui`),
      // mirroring the tsconfig paths and the pattern used by the web app.
      // Dashboard-local code imports via relative paths.
      "@": fileURLToPath(new URL("../../packages/ui/src", import.meta.url)),
    },
  },
  server: {
    port: 3003,
    strictPort: true,
    proxy: {
      // Dev proxy to the API server (apps/api, port 4000). The API routes are
      // mounted at the root (`/auth`, `/workspace`), not under `/api`.
      "/auth": "http://localhost:4000",
      "/workspace": "http://localhost:4000",
    },
  },
  preview: {
    port: 3003,
    strictPort: true,
  },
});
