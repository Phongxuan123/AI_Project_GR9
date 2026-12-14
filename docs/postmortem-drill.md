# Postmortem – Production incident drill, 4 injected faults (blameless)

- **Date / duration:** 14 Dec 2026, 17:31–17:48 (ICT, UTC+7), about 17 minutes for four faults, one after another.
- **Severity:** SEV3 for each fault. Only demo data exists and nobody outside the team uses the site.
- **Detected by:** the team itself, using the browser, `/health`, Render Logs and Render Events. This was a drill: the team broke its own live deployment on purpose and fixed it again. It was not a real customer incident.

## Summary

We broke the live PreOnic deployment (Vercel → Render → Neon) in four different ways to find out whether the runbook, `/health` and the structured logs are enough to diagnose each one. All four were found and fixed from the logs and the dashboards. Two of the faults (missing variable, bad database URL) never reached users, because Render keeps the previous instance running when a new deploy fails. Two did reach users: the wrong CORS origin and the missing table (the contract list returned HTTP 500 for about 1 min 50 s). The drill exposed three weak spots, listed under Action items. The most important one: `/health` stayed green while the API was returning 500.

## Timeline

Times are ICT (UTC+7), taken from the [drill log](notes/drill-log.txt) (kept in UTC) and from Render Events.

| Time | Fault | Event |
|------|-------|-------|
| 17:31:06 | CORS | First attempt to set a wrong `CORS_ORIGIN`. The value did not change (the dashboard field ignored our typing), so Render redeployed with identical settings. We noticed because the app still worked. |
| 17:33:05 | CORS | Real injection: `CORS_ORIGIN` set to `https://sai-origin.example.com`, saved, redeploy started. |
| 17:34:44 | CORS | Detected: a `fetch` from the Vercel page to the API threw `TypeError: Failed to fetch`. The Render log still showed 200 for the same calls. The page itself still displayed the old contract list. |
| 17:35:10 | CORS | Fix: `CORS_ORIGIN` set back to `https://preonic-kappa.vercel.app`, redeploy. |
| 17:36:42 | CORS | Recovered: browser fetch from the Vercel origin works again. |
| 17:36:57 | Missing variable | Injection: `CORS_ORIGIN` deleted, redeploy started. |
| 17:38:11 | Missing variable | Detected: Render Events shows "Deploy failed" after 46 s. The log contains `Invalid or missing environment variables: CORS_ORIGIN. See .env.example.` The previous instance kept answering `/health` with 200. |
| 17:38:37 | Missing variable | Fix: variable added again with the correct value, redeploy. |
| 17:40:12 | Missing variable | Recovered: deploy live, `/health` 200, contract list 200. |
| 17:40:45 | Missing table | Injection: table `Milestone` renamed to `Milestone_drill` in Neon (simulates a database that does not match the deployed code). |
| 17:41:22 | Missing table | Detected: `/health` returned `{"status":"ok","db":"ok"}` but `GET /api/contracts` returned 500 `{"error":"Internal error","requestId":"…"}`. Searching Render Logs for that `requestId` found `PrismaClientKnownRequestError` code `P2021`: table `public.Milestone` does not exist. |
| 17:41:39 | Missing table | First fix attempt (rename back). Check at 17:41:47 still showed 500: the statement had not actually run (the SQL editor did not execute it). |
| 17:42:35 | Missing table | Statement re-run, API returns 200 with the saved contract. Recovered. |
| 17:43:16 | Bad database URL | First injection: one character appended to the end of `DATABASE_URL`. No effect: deploy live, `/health` ok. The client library tolerated the invalid `sslmode` value. |
| 17:45:25 | Bad database URL | Second injection: one character inserted into the database user name, redeploy. |
| 17:46:10 | Bad database URL | Detected: deploy failed after about 25 s ("Exited with status 1 while building your code", because `prisma migrate deploy` runs in the build step). `/health` of the running instance stayed 200. |
| 17:47:13 | Bad database URL | Fix: the extra characters removed from `DATABASE_URL`, redeploy. |
| 17:48 | Bad database URL | Recovered: Render Events shows "Deploy live", `/health` 200, contract list 200. |

## Root cause

All four faults were deliberate configuration or schema changes, so the cause of each outage is known. The useful root causes are why each one was easy or hard to see:

1. **Wrong CORS origin.** The browser refuses to expose the response, but the server sees a normal request and logs 200. No server-side signal exists. The page kept showing the previous contract list because the browser served the earlier `GET` response from its HTTP cache, which made the site look healthy.
2. **Missing environment variable.** Startup validation stops the server and names the missing key without printing any value. Render treats the failed deploy as failed and leaves the old instance running.
3. **Missing table.** `/health` only runs a trivial query against the database. It does not check that the tables the app needs exist, so a schema mismatch is invisible to it.
4. **Bad database URL.** The same wrong value breaks the build step (migrations) before the server starts. The reason is in the build output, not in the application log, and Render's log page warns that newer logs may be unavailable after a failed deploy.

## How we diagnosed it

- **Logs that helped:** the one-line JSON request log (`reqId`, `statusCode`, `responseTime`), the generic 500 body that carries only a `requestId`, and the name-only startup error. Searching Render Logs for the `requestId` from the 500 response led straight to the stack and the Prisma error code.
- **Dashboards that helped:** Render Events (deploy failed / deploy live with timestamps).
- **Where the tooling misled us:** the browser showed old data after the CORS fault; the first "fix" for the missing table silently did not run, and only a second check of the API showed it. In both cases the habit that saved us was to re-test the user-facing API after every change, not to trust the dashboard.
- **AI agent:** the agent drove the dashboards and wrote the log, and it was wrong twice in this drill: it believed the first CORS change and the first table rename-back had been applied. Both were caught by re-checking the live site. Humans still need to confirm the final state.

## Fix

Each fault was reversed by restoring the original value: `CORS_ORIGIN`, the missing variable, the table name and the `DATABASE_URL` shape. Database data was never removed, and the saved demo contract was still returned after the last fix. No code change was needed during the drill.

## What went well / what did not

- Went well: name-only environment errors, `requestId` in every 500, previous instance kept alive during failed deploys, the runbook table pointed to the right first action for CORS, env errors and P2021.
- Did not go well: `/health` green during an outage, browser cache hiding the CORS failure, failed-deploy reasons living in the build log, and an invalid `sslmode` value accepted without a warning.

## Action items

| Action | Owner | Due |
|--------|-------|-----|
| Make `/health` also run a cheap query on a required table (for example `SELECT 1 FROM "Contract" LIMIT 1`) so a missing table returns 503. | Team | Before next release |
| Send `Cache-Control: no-store` on `/api/*` responses so a browser cannot show stale data after a CORS or network failure. | Team | Before next release |
| Validate the `DATABASE_URL` query string at startup (allowed `sslmode` values) and print only the parameter name when invalid. | Team | Next sprint |
| Add to the runbook: after any change, re-check `GET /api/contracts` from the browser origin, not only `/health` (done in this PR). | Team | Done |
| Document in the runbook where Render shows failed-deploy output (Events → deploy logs) and that migrations run in the build step (done in this PR). | Team | Done |

## Evidence

Raw timestamps (UTC) are in [notes/drill-log.txt](notes/drill-log.txt). Screenshots from the live Render dashboard:

- Missing variable: ![Deploy log with the name-only environment error](img/drill-missing-env.jpg)
- Missing table, found by `requestId`: ![Log entry with Prisma P2021](img/drill-missing-table.jpg)
- Bad database URL: ![Render Events showing the failed deploy](img/drill-bad-database-url.jpg)
- After the drill, all four faults reverted: ![Render Events after the drill](img/render-events-after-drill.jpg)
