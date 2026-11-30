# PreOnic

A web app for creating and managing guaranteed-purchase (bao tiêu) contracts for agricultural produce between farmers and buying enterprises.

Stack: React + Vite + TypeScript (`client/`), Node.js + Express + TypeScript (`server/`), Prisma + SQLite, zod. npm workspaces monorepo.

## Prerequisites

- Node.js 20.19 or newer (or 22.12 or newer) and npm

## Setup

Run these from the repository root.

1. Install dependencies:

   ```
   npm install
   ```

2. Create the env file from the example (once):

   - Windows: `copy .env.example server\.env`
   - macOS / Linux: `cp .env.example server/.env`

3. Create the database:

   ```
   cd server
   npx prisma migrate dev --name init
   cd ..
   ```

## Run

From the repository root:

```
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:3000 (for example http://localhost:3000/api/contracts)

The client proxies `/api` to the API, so open the client URL in the browser.

## Troubleshooting

- **Port already in use.** The client uses port 5173 and the API uses port 3000. Stop whatever else is using them (on Windows, `netstat -ano | findstr :3000` shows the process id), then run `npm run dev` again.
- **`EPERM` when running `npx prisma generate` on Windows.** Stop the dev server first, then run `npx prisma generate` from `server/`.
- **Never commit `.env`.** `server/.env` is git-ignored. Put any new variable in `.env.example` instead.
