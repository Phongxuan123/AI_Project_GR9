# CLAUDE.md

## Project
PreOnic: a web app where farmers and buying enterprises create, sign and carry out guaranteed-purchase (bao tiêu) contracts for agricultural produce, with escrow milestones that both sides confirm. Users: farmers and small/medium buying enterprises.
Spec: `docs/PRD.md` (user stories US-01..US-05 are Must). Problem statement: `docs/problem-statement.md`.

## Stack
- `client/`: React + Vite + TypeScript
- `server/`: Node.js + Express + TypeScript
- Database: Prisma ORM + SQLite (file `server/prisma/dev.db`). PostgreSQL in Session 9.
- Validation: zod (server side, in `server/src/schemas/`)
- Monorepo: npm workspaces (`client`, `server`)
- Allowed helper packages (explained and approved): `concurrently` (run client and server together), `tsx` (run TypeScript on the server). Nothing else without asking.

## Commands (run from repo root)
- Install:        `npm install`  (then copy `.env.example` to `server/.env` once)
- Dev (both):     `npm run dev`          (client http://localhost:5173, API http://localhost:3000)
- Dev server:     `npm run dev -w server`
- Dev client:     `npm run dev -w client`
- DB migrate:     `cd server && npx prisma migrate dev --name <change>`
- DB viewer:      `cd server && npx prisma studio`
- Prisma client:  `cd server && npx prisma generate`  (stop the dev server first on Windows, or it fails with EPERM)
- Build:          `npm run build`
- Lint:           not set up yet
- Test:           not set up yet (Session 4). Do not invent `npm test`.

## Folder structure
```
client/src/pages/        one file per page
client/src/api/          fetch helpers that call /api/*
server/src/routes/       one router per entity
server/src/schemas/      zod schemas
server/prisma/           schema.prisma and migrations
docs/                    PRD and other specs
Templates/               course templates (do not edit)
```

## Conventions
- REST under `/api/<entities>` (plural, lowercase). Main entity: Contract, `/api/contracts`.
- Validation errors: HTTP 400 with `{ "error": "<message>" }`. Not found: 404.
- TypeScript strict mode. No `any` unless a comment explains why.
- Validate every request body with zod in the route, using the schema from `server/src/schemas/`.
- Money is an integer amount in VND. Payment terms values: `50_50`, `30_70`, `100_delivery`, `100_upfront`.
- Vite proxies `/api` to the server; never hard-code `http://localhost:3000` in the client.
- File names in kebab-case; React components in PascalCase.

## Workflow rules
- Always show a plan and the list of files before writing code. Wait for approval.
- Never commit to `main`; work on a feature branch and open a PR. Never run `git push --force`.
- Never read, create or edit `.env`. Use `.env.example` for new variables. `.gitignore` must contain `.env`, `node_modules` and `*.db`.
- Do not add npm dependencies without asking first and explaining why.
- Only implement what is asked. List suggestions separately.
- If something in the PRD is unclear, ask instead of guessing.
- Update this file when the stack or a command changes.

## Lessons from Lab 03 (rules added)
- Implement one plan step at a time; stop after each step and say how to verify it. One step = one commit.
- Save the approved plan in `docs/notes/us-XX.md` before coding and tick steps off as they finish.
- Use `git add -A` (not `commit -am`) so new files are included, then check `git status`. Never commit logs or `*.db`.
- Do not refactor files the current story does not need. If an AC depends on a later story, say so in the plan.
- Stop the dev server before `prisma generate` / `migrate dev` on Windows (EPERM otherwise).
- Empty query parameters mean "no filter", not "match nothing".
