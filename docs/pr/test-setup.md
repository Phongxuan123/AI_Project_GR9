## What
Test setup and CI for Lab 04: Vitest + Supertest (server), Vitest + Testing Library + jsdom (client), Playwright E2E, and a GitHub Actions workflow that runs them on every pull request.

## How
- `server/src/app.ts` exports the Express app without calling `listen`; `index.ts` only starts the server.
- Server tests use a separate SQLite file `server/prisma/test.db`, built from the real migrations before the run (`tests/global-setup.ts`) and emptied before each test (`tests/setup.ts`). Test files run one after another because they share that database.
- Client tests: jsdom + `@testing-library/react`.
- E2E: `playwright.config.ts` starts both dev servers (`webServer`) on `server/prisma/e2e.db`, reset by `e2e/reset-db.mjs`.
- Scripts: `npm test` (server + client), `npm run test:e2e`. `server` gets `postinstall: prisma generate` so a fresh `npm ci` (CI) has the Prisma client.
- `.github/workflows/ci.yml`: `npm ci`, lint (if present), `npm test`, Playwright install, `npm run test:e2e`.
- `CLAUDE.md`: test commands and testing rules updated.
- New dev dependencies (all from the Lab 04 prompt): `vitest`, `supertest`, `@types/supertest`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`, `@playwright/test`.

## Acceptance criteria check (manual)
| AC | How I checked | Result |
|----|---------------|--------|
| `npm test` runs | ran it from the repo root | Pass: server 2 tests, client 2 tests |
| `npm run test:e2e` can start the app | ran it | Pass: starts both servers, smoke test passes |
| Existing app still builds | `npm run build`, `tsc --noEmit` on both workspaces | Pass |

## AI usage
- Plan first: files and packages listed before writing; nothing outside the Lab 04 prompt was added.
- One bug found while checking: resetting the E2E database inside `playwright.config.ts` also ran in every worker and deleted the database mid-run; moved to the `webServer` command (`e2e/reset-db.mjs`).
- Written by the AI assistant (Claude Desktop) and checked by running every command.

## Review
Reviewer: (a teammate who did not open this PR). Needs at least 2 line comments (1 question, 1 suggestion). Not reviewed yet when this text was written.

## Screenshots
Not applicable (no UI change).
