import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  retries: process.env.CI === "true" ? 1 : 0,
  use: {
    baseURL: process.env.FORSETI_E2E_URL ?? "http://127.0.0.1:8090",
    headless: true,
  },
});
