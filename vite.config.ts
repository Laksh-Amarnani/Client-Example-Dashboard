import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => ({
  base: loadEnv(mode, ".", "BASE_").BASE_PATH || "/",
  // The polyfill uses fetch, which the security headers block.
  build: { modulePreload: { polyfill: false } },
}));
