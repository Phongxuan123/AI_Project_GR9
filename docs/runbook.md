# PreOnic operations runbook

## Services

The Vercel client calls the Render Express API, which uses Neon PostgreSQL. Look up the public origins in README → Live once published. Until then use the production domains in each hosting dashboard. Append `/health` to the API origin. A healthy probe returns HTTP 200 and `{"status":"ok","db":"ok"}`. A 503 returns `{"status":"degraded","db":"unreachable"}`.

## Run locally

Follow [README setup and tests](../README.md#setup) to start PostgreSQL 16 in Docker on loopback port 55439, create app, app_test and app_e2e, and export the four shell variables. Run from the repository root.

```sh
npm ci
npm run db:deploy -w server
npm run dev
```

Check http://localhost:3000/health. Stop the dev servers before testing. With Chromium installed, run `npm test`, `npm run test:hooks` and `npm run test:e2e`. Never point the two reset URLs at persistent data. For a production smoke test, set NODE_ENV to production, run `npm run build -w server` then `npm run start -w server` and check the same endpoint.

## Environment variables

All examples are illustrative. Enter secrets in the provider dashboard only.

| Name | Where set | Example | Required |
|---|---|---|---|
| DATABASE_URL | Render and local server shell | `postgresql://user:password@localhost:5432/app` | Yes, direct Neon URL with TLS in production |
| CORS_ORIGIN | Render and local server shell | `http://localhost:5173` | Yes, exact frontend origin |
| NODE_ENV | Render | `production` | Set in production, defaults to development |
| PORT | Render automatically | `3000` | No, defaults to 3000 |
| LOG_LEVEL | Render | `info` | No, defaults to info |
| VITE_API_URL | Vercel production build | `https://api.example.test` | Yes for separate hosting, empty for dev |
| TEST_DATABASE_URL | Shell or CI | `postgresql://postgres:postgres@localhost:5432/app_test` | Override for non-default test database |
| E2E_DATABASE_URL | Shell or CI | `postgresql://postgres:postgres@localhost:5432/app_e2e` | Override for non-default E2E database |

## Deploy

1. For initial setup, provision an empty Neon database. Use its direct connection for both Prisma migrations and runtime. Connect the Render Blueprint at the repository root to main and enter the two unsynced values. Import client/ on Vercel as a Vite project with access to the parent workspace. Set the API origin and confirm the production frontend origin in Render.
2. Once connected, merging to main triggers both builds. Allow about 3–5 minutes. Check the commit on both dashboards. Render installs development tools, generates Prisma Client, compiles the server and runs migrate deploy before starting the API.
3. Open the API health endpoint and confirm the 200 body above. In Render Logs find the JSON entry for GET /health with level 30, res.statusCode 200, responseTime in milliseconds and reqId matching the x-request-id response header. Filter level 50 for failures. Use the requestId from a 500 response to locate the server stack. Remove sensitive details before sharing logs.
4. Open the frontend, refresh a nested route and load the contracts list. A successful SELECT 1 alone cannot confirm tables exist.

## Roll back

- Render → Events → select the previous working deploy → Rollback. Confirm the active commit and repeat the health and list checks.
- Vercel → Deployments → select a known good compatible build → Promote to Production. Verify its baked-in API origin.
- Database changes move forward only. Apply a reviewed corrective migration through the release pipeline. Never reset production. Check schema compatibility before reverting code.

## Diagnose

| Symptom | Evidence | First action |
|---|---|---|
| /health returns 503 | Level 50 with Prisma P1001 when supplied, a database reachability message or a three-second timeout | Check Neon activity and the direct DATABASE_URL host and port privately. Resume the database or correct the value, then retry. |
| Server exits before listening | stderr shows `Invalid or missing environment variables: ... See .env.example.` | Inspect only the named keys in Render, fix missing or malformed values and redeploy. |
| Page loads without data, browser reports CORS | Compare Network target and Origin with Render settings. No matching API log suggests a wrong target or a blocked request. An OPTIONS entry alone can indicate failed preflight. | Check the Vercel build target first, then match CORS_ORIGIN exactly and redeploy the affected service. |
| Contracts fail despite green health | The matching 500 log reports a missing table or column (P2021 or P2022) | Check the deployment migration output and target database. Apply the missing reviewed migration with migrate deploy against the direct URL. |

## Known issues

- Free services may sleep. Allow 30–60 seconds for the first request and warm up before a demo.
- Use the direct Neon connection throughout. This schema uses one URL for the application and migrations.
- VITE_API_URL is public and fixed at build time. Redeploy Vercel after changing it.
- CORS_ORIGIN must match scheme, host and non-default port without a trailing slash. Preview domains are separate origins.
