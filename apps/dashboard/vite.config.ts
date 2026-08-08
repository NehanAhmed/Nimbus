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
      // Dev proxy to the API server (apps/api, port 4000). API calls are
      // namespaced under `/api` (see src/lib/api.ts) so they don't collide with
      // SPA routes like `/auth/login`. The API mounts its routes at the root,
      // so strip the `/api` prefix before forwarding.
      "/api": {
        target: "http://localhost:4000",
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
      // Realtime WebSocket (workspace events). The client connects to
      // `ws://<host>/ws` and the server reads the access-token cookie on the
      // HTTP upgrade, so no auth headers are needed — just forward. The socket
      // is same-origin in dev (via this proxy) and in production (same domain),
      // which keeps the cookie attachable.
      "/ws": {
        target: "ws://localhost:4000",
        ws: true,
      },
    },
  },
  preview: {
    port: 3003,
    strictPort: true,
  },
});
