import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["docs/review-comparison/verify/*.test.tsx"],
    setupFiles: ["client/src/test/setup.ts"],
  },
});
