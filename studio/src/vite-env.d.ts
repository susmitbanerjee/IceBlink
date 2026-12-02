/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "fixtures" answers the API from src/fixtures, in dev and tests only. */
  readonly VITE_API?: "fixtures" | "http";
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
