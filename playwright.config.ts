import { defineConfig } from "@playwright/test";
import { databaseUrl } from "./scripts/test-db.cjs";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: "http://localhost:5173", trace: "retain-on-failure" },
  webServer: {
    command: "node e2e/reset-db.mjs && npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { DATABASE_URL: databaseUrl("e2e"), CORS_ORIGIN: "http://localhost:5173", NODE_ENV: "test", VITE_API_URL: "", PORT: "3000" },
  },
});
