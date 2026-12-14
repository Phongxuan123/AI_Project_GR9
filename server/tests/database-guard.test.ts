import { expect, it, vi } from "vitest";
import { databaseUrl } from "../../scripts/test-db.cjs";

it.each([
  ["test", "app"],
  ["test", "app_e2e"],
  ["e2e", "app_test"],
  ["e2e", "app?schema=app_e2e"],
  ["test", "app/../app_test"],
])("rejects unsafe %s database paths before invoking Prisma (%s)", (kind, path) => {
  const key = kind === "test" ? "TEST_DATABASE_URL" : "E2E_DATABASE_URL";
  vi.stubEnv(key, "postgresql://localhost/" + path);
  try {
    expect(() => databaseUrl(kind)).toThrow("Refusing reset");
  } finally {
    vi.unstubAllEnvs();
  }
});
