# Production preparation

- [x] Generate and inspect the PostgreSQL baseline and isolate destructive test resets.
- [x] Prove startup validation, then wire validated configuration.
- [x] Test and implement health, request logging, error handling and CORS.
- [x] Configure client builds, hosting and CI.
- [x] Verify production behaviour locally and document recovery.

## Decisions

- Use the same direct Neon URL for Prisma migrations and runtime. The initial PostgreSQL migration targets a fresh database. It creates Contract and Milestone with a unique contractId/step index, cascading deletes, double precision quantity, timestamp(3) dates and int4 VND amounts capped at 2,147,483,647. No historical data is imported.
- Docker Desktop on Windows ran postgres:16-alpine on 127.0.0.1 port 55439. See [setup](../../README.md#setup) for the three databases and overrides. CI uses postgres:16 on 5432. Each runner checks its own database suffix and rejects URL options before resetting. Playwright starts its own servers to avoid reusing a development session.
- Bound the SELECT 1 response to three seconds. The timeout limits HTTP waiting and does not cancel an in-flight Prisma query.
- Accept request IDs matching `^[A-Za-z0-9._-]{1,64}$` or generate a UUID. Record the exception and timing together on response close to avoid duplicate log lines. Exclude query strings, headers and bodies. Restrict CORS with a single-entry allowlist so a mismatching origin gets no allow header.
- Use the shell for configuration. The client reads VITE_API_URL at build time and defaults to the development proxy. The existing server TypeScript build already emits dist/index.js.

## Test inventory

- New server tests in env.test.ts exercise valid and invalid child process startup, including missing, secret-bearing and trailing-slash inputs.
- New operations.test.ts covers a live query, rejection, timeout, IDs, JSON fields, redaction, CORS and preflight. New database-guard.test.ts checks unsafe reset targets.
- The only existing assertion change is the security-errors.test.ts internal failure case. It now verifies the exact generic response, matching header and single sanitized error log with a server stack.
- New client base.test.ts checks both the proxy and an absolute API base ending with a slash. Existing browser scenarios are unchanged.

## Local verification

- `prisma migrate dev --name init_postgres` generated and applied the baseline. The original 118 server and 23 client tests passed before adding new coverage. Startup and operations tests failed before implementation and passed afterwards.
- `npm ci`, `npm audit --audit-level=high` (zero vulnerabilities), `npx tsc --noEmit -p server`, `npx tsc --noEmit -p client` and `npm run build` passed.
- `npm test` passed 134 server and 25 client tests. `npm run test:hooks` passed 9 and `npm run test:e2e` passed 5.
- With VITE_API_URL set to `https://api.example.test`, `npm run build -w client` produced a JavaScript bundle containing that origin. Removed the generated client output after checking.
- With NODE_ENV set to production, the full render.yaml build command succeeded locally including migrate deploy. `npm run start -w server` returned 200 on /health. A separate production process pointed at a nonexistent host returned 503 on /health and 500 on /api/contracts. Each request produced one matching JSON line. Only the two errors had stacks, confined to logs.
