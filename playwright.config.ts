import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  use: {
    baseURL: "http://localhost:4179",
    channel: "chrome", // the installed browser; nothing extra to download
    viewport: { width: 360, height: 800 },
    hasTouch: true,
  },
  webServer: { command: "npm run build && node scripts/serve.mjs 4179", url: "http://localhost:4179", reuseExistingServer: false },
});
