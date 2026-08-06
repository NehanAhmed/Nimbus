/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the Nimbus API. Empty string = same origin (dev proxy). */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
