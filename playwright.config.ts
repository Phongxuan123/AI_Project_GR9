import { defineConfig } from "@playwright/test";

// The E2E run uses its own SQLite file (server/prisma/e2e.db), rebuilt from the migrations each time.

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: "http://localhost:5173", trace: "retain-on-failure" },
  webServer: {
    command: "node e2e/reset-db.mjs && npm run db:deploy -w server && npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { DATABASE_URL: "file:./e2e.db", PORT: "3000" },
  },
});
