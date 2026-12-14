# PreOnic

A web app for creating and managing guaranteed-purchase (bao tiêu) contracts for agricultural produce between farmers and buying enterprises.

Stack: React + Vite + TypeScript (`client/`), Node.js + Express + TypeScript (`server/`), Prisma + PostgreSQL, zod. npm workspaces monorepo.

## Live

| What | URL |
|---|---|
| Frontend (Vercel) | https://preonic-kappa.vercel.app |
| Backend API (Render) | https://preonic-api.onrender.com |
| Health check | https://preonic-api.onrender.com/health |
| Database | Neon PostgreSQL (private) |

The backend runs on a free Render instance and sleeps when idle. The first request after a pause can take 30–60 seconds. `/health` answers `{"status":"ok","db":"ok"}` when the API can reach the database. Each request is logged as one JSON line in Render Logs, see [the log viewer screenshot](docs/img/render-logs.jpg). Operations steps are in the [runbook](docs/runbook.md) and the incident drill is in the [postmortem](docs/postmortem-drill.md). Presentation: [docs/demo-day.pdf](docs/demo-day.pdf).

Open bugs: the GitHub issue list is empty. Known findings are triaged in [security-report.md](docs/security-report.md), [bug-hunt.md](docs/bug-hunt.md) and the action items of the [postmortem](docs/postmortem-drill.md).

## Prerequisites

- Node.js 24.15+ (24 LTS) and npm
- PostgreSQL 16 or Docker for local development and tests

## Setup

Use Node.js 24.15+ (24 LTS), npm and PostgreSQL 16. From the repository root, start an isolated server with Docker or use an existing local PostgreSQL installation. Reserve three empty databases for this project. The commands below use the same loopback port as the Windows verification run.

```sh
docker run -d --rm --name preonic-lab09 -e POSTGRES_PASSWORD=postgres -p 127.0.0.1:55439:5432 postgres:16-alpine
```

Wait until PostgreSQL is ready. This disposable container loses its data on stop. For persistent development use a separate installation or a persistent volume.

```sh
docker exec preonic-lab09 createdb -U postgres app
docker exec preonic-lab09 createdb -U postgres app_test
docker exec preonic-lab09 createdb -U postgres app_e2e
```

Set these shell variables for the current session. The examples use disposable local credentials. For the default PostgreSQL port (5432), use the values in `.env.example`.

```powershell
$env:DATABASE_URL='postgresql://postgres:postgres@127.0.0.1:55439/app'
$env:TEST_DATABASE_URL=$env:DATABASE_URL+'_test'
$env:E2E_DATABASE_URL=$env:DATABASE_URL+'_e2e'
$env:CORS_ORIGIN='http://localhost:5173'
```

```sh
export DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55439/app
export TEST_DATABASE_URL="${DATABASE_URL}_test" E2E_DATABASE_URL="${DATABASE_URL}_e2e"
export CORS_ORIGIN=http://localhost:5173
```

```sh
npm ci
npm run db:deploy -w server
npm run dev
```

Open http://localhost:5173 and check http://localhost:3000/health. Leave `VITE_API_URL` unset to proxy `/api` through Vite.

## Tests

Stop both development servers first and keep the shell variables above. Each suite resets its own database from migrations. Use disposable databases only. The reset guard requires plain PostgreSQL URLs without query options and distinct suffixes (`_test` for Vitest and `_e2e` for Playwright). Without overrides the tests use localhost port 5432 and databases `app_test` and `app_e2e`.

```sh
npm test
npm run test:hooks
npx playwright install chromium
npm run test:e2e
```

## Deploy

See the [operations runbook](docs/runbook.md) for Vercel, Render and Neon configuration, rollout checks and recovery.

## Troubleshooting

- **Port already in use.** The client uses port 5173 and the API uses port 3000. Stop whatever else is using them (on Windows, `netstat -ano | findstr :3000` shows the process id), then run `npm run dev` again.
- **`EPERM` when running `npx prisma generate` on Windows.** Stop the dev server first, then run `npx prisma generate` from `server/`.
- **Never commit `.env`.** `server/.env` is git-ignored. Put any new variable in `.env.example` instead.
