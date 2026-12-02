// Start every E2E run from an empty database (the config file is also loaded by each worker,
// so the reset cannot live there).
import { rmSync } from "node:fs";
for (const f of ["e2e.db", "e2e.db-journal"]) rmSync(new URL(`../server/prisma/${f}`, import.meta.url), { force: true });
