import { defineConfig } from "vitest/config";
import { databaseUrl } from "../scripts/test-db.cjs";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: { DATABASE_URL: databaseUrl("test"), CORS_ORIGIN: "http://localhost:5173", LOG_LEVEL: "info" },
    globalSetup: ["./tests/global-setup.ts"],
    setupFiles: ["./tests/setup.ts"],
    fileParallelism: false,
  },
});
