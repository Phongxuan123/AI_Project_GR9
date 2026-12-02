import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";

// Build a fresh test database from the real migrations before any test runs.
export default function setup() {
  const prismaDir = path.resolve(__dirname, "../prisma");
  for (const f of ["test.db", "test.db-journal"]) rmSync(path.join(prismaDir, f), { force: true });
  execSync("npx prisma migrate deploy", {
    cwd: path.resolve(__dirname, ".."),
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "pipe",
  });
}
