const { execFileSync } = require("node:child_process");
const path = require("node:path");

function databaseUrl(kind) {
  const variable = kind === "test" ? "TEST_DATABASE_URL" : "E2E_DATABASE_URL";
  const value = process.env[variable] ?? `postgresql://postgres:postgres@localhost:5432/app_${kind}`;
  const url = URL.parse(value);
  if (!url || !["postgresql:", "postgres:"].includes(url.protocol) || !url.hostname ||
      !/^\/[a-zA-Z0-9_]{1,63}$/.test(url.pathname) || !url.pathname.endsWith("_" + kind) ||
      url.search || url.hash || value.slice(value.indexOf("://") + 3).split("/").length !== 2 || !value.endsWith(url.pathname)) {
    throw new Error(`Refusing reset: ${variable} must point to a dedicated _${kind} database without URL options`);
  }
  return value;
}

function resetDatabase(kind) {
  const DATABASE_URL = databaseUrl(kind);
  const cli = path.join(path.dirname(require.resolve("prisma/package.json")), "build/index.js");
  execFileSync(process.execPath, [cli, "migrate", "reset",
    "--force", "--skip-generate", "--skip-seed"], {
    cwd: path.resolve(__dirname, "../server"),
    env: { ...process.env, DATABASE_URL },
    stdio: "pipe",
  });
}

module.exports = { databaseUrl, resetDatabase };
