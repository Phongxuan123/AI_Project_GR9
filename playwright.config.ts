import { defineConfig } from "@playwright/test";
import { rmSync } from "node:fs";

// The E2E run uses its own SQLite file, rebuilt from the migrations each time.
for (const f of ["e2e.db", "e2e.db-journal"]) rmSync(`server/prisma/${f}`, { force: true });

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: "http://localhost:5173", trace: "retain-on-failure" },
  webServer: {
    command: "npm run db:deploy -w server && npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { DATABASE_URL: "file:./e2e.db", PORT: "3000" },
  },
});
