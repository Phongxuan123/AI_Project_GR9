import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";

function boot(database?: string, origin = "https://private.example.test") {
  return spawnSync(process.execPath, ["--import", "tsx", "src/env.ts"], {
    encoding: "utf8",
    env: { ...process.env, DATABASE_URL: database, CORS_ORIGIN: origin },
    timeout: 10000,
  });
}

const valid = "postgresql://localhost/app";

it.each([
  [undefined, undefined, "DATABASE_URL"],
  ["https://s3cr3t-token.invalid", undefined, "DATABASE_URL"],
  [valid, "https://private.example.test/", "CORS_ORIGIN"],
] as const)("rejects invalid configuration without printing values (case %#)", (database, origin, name) => {
  const result = boot(database, origin);
  expect(result.status).toBe(1);
  expect(result.stderr.trim()).toBe(`Invalid or missing environment variables: ${name}. See .env.example.`);
  expect(result.stdout).toBe("");
}, 12000);

it("accepts a PostgreSQL URL and a single origin", () => {
  expect(boot(valid).status).toBe(0);
}, 12000);
