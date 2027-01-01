import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import { site } from "./build/plugin";

export default defineConfig(({ mode }) => ({
  base: loadEnv(mode, ".", "BASE_").BASE_PATH || "/",
  plugins: [site()],
  worker: { format: "es", plugins: () => [site()] },
  // The polyfill uses fetch, which the security headers block.
  build: { modulePreload: { polyfill: false } },
  test: { include: ["tests/unit/**/*.test.ts"] },
}));
