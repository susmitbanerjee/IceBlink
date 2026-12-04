import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/** Where `make studio-dev` finds a local iceblink: the default [studio] http_listen. */
const LOCAL_ICEBLINK = "http://127.0.0.1:8123";

/**
 * The headers iceblink sends with Studio (crates/iceblink-studio/src/headers.rs). `vite preview`
 * sends them too, so the browser tests fail if the build ever needs an inline script or style.
 */
const STUDIO_HEADERS = {
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; "),
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export default defineConfig({
  base: "/studio/",
  plugins: [react()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // Every asset stays a file under assets/ with a content hash: no data: URLs in the bundle.
    assetsInlineLimit: 0,
    // Every browser Studio supports preloads modules itself.
    modulePreload: { polyfill: false },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: {
      "/studio/api": LOCAL_ICEBLINK,
    },
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
    strictPort: true,
    headers: STUDIO_HEADERS,
  },
  test: {
    environment: "jsdom",
    // Tests answer the API from src/fixtures (src/api/createApi.ts).
    // TZ: clock times in tests read as the design's, in IST.
    env: { VITE_API: "fixtures", TZ: "Asia/Kolkata" },
    include: ["src/**/*.test.{ts,tsx}", "tests/unit/**/*.test.ts"],
    setupFiles: ["./src/test/setup.ts"],
    restoreMocks: true,
    unstubGlobals: true,
  },
});
