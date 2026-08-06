/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the Nimbus API. Defaults to `/api` (dev proxy to port 4000). */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
