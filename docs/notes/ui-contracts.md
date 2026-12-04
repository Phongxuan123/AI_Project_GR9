# Contracts UI · Lab 06 plan

- [x] Fast-forward `main` and create `feat/ui-contracts` at `6e822a7`.
- [x] Record the clean baseline with installation, unit/API tests and E2E.
- [x] Add list and card prototypes in `client/src/components/generated/`, each with separate Vietnamese mock data. Capture both at 1280 and 375 px and score them in `docs/ui/`.
- [x] Commit the new state tests in `client/src/pages/contracts-ui-states.test.tsx` before implementing the behaviour.
- [x] Install Tailwind v4 in the client, extract design tokens into `client/src/styles/tokens.css`, split the Contracts page into components, and wire the chosen layout to the existing API. Remove unused generated components and mock data. Update `CLAUDE.md`.
- [x] Add a keyboard and responsive spec in `e2e/responsive-a11y.spec.ts`. Verify the old E2E, audit accessibility, and capture desktop, mobile and offline evidence.
- [x] Add the API-based demo seed in `scripts/demo-seed.mjs`, its root npm script, the runbook in `docs/demo.md`, and feedback drafts in `docs/ui/mvp-feedback.md`.
- [x] Run the complete test, build and type-check matrix, test persistence and mutations, and record evidence in `docs/ui/` and `docs/pr/ui-contracts.md`.
- [x] Open one PR against `main`. [PR #13](https://github.com/Phongxuan123/AI_Project_GR9/pull/13)

The current API, draft-only editing and deletion, and escrow rules stay in place. Server files, existing tests, CI configuration, hooks and Playwright configuration are protected. Table rows and accessible action names are part of the existing UI contract.

## Decisions

- Option A scored 11/12 and Option B scored 8/12. Use A's filter and rows, with B's badges and stacked mobile details. The B capture shows the floating button overlapping a status badge. Install Tailwind during the prototype commit so both designs can be captured with the same tokens.
- The state-test commit recorded four failures (loading announcement, retry, filter, deposit label) and two passes (empty state and button names). The same file reached 6/6 after wiring. The chosen generated list wrapper is imported on the real screen. Both mocks, the unused preview components and the temporary preview files were removed.
- List refreshes keep rows in place during a contract mutation. Keep retrieval failures separate from action errors so rejected operations retain their server messages while a failed list request offers Retry.
- Clean baseline `6e822a7`: `npm ci` succeeded, 99 server tests, 17 client tests and 4 browser tests passed. On Windows the first migrations returned `Error: Schema engine error:`. An explicit local Prisma engine path and diagnostic logging (`RUST_LOG=debug`, `DEBUG=prisma:schemaEngine:*`) allowed the unmodified test commands to run with Node 24. [Main CI](https://github.com/Phongxuan123/AI_Project_GR9/actions/runs/47289960959) also passed on that SHA.
- The first Lighthouse pass flagged the mismatch in visible and accessible confirmation names even with a category score of 100. Use the full existing accessible name as button text. Both final audits scored 100 with no failed scored items. The automatic audit complements the recorded Playwright keyboard and persistence checks.
- Seed using the existing localhost API and a separate database. Repeated runs resume matching demo fixtures, and a database containing unrelated contracts is left alone.

## Verification

Clean install, build and TypeScript checks passed. The final run passed 99 server tests, 23 client tests, 9 hook tests and 5 Playwright tests, including all four existing cases. The Playwright runner started the app through the existing dev command. Runtime API verification used a separate migrated SQLite database with the four seeded examples. A second seed run left the results identical. Browser create, edit and delete returned 201, 200 and 204 and persisted through reload. Stopping the actual API process produced the error screenshot.

| Temporary mutation | Assertion that failed |
| --- | --- |
| Bypass the filter | Only matching rows are shown. |
| Hide the load error branch | A failed fetch shows the friendly alert. |
| Remove the visible deposit label | Every control has an accessible name and visible label. |
| Leave Retry without a handler | Retry loads contracts after a failed fetch. |
| Replace Record deposit with a div | The action is available as a named button. |

Restoring the original code brought all six state tests back to green.

The PR's [checks tab](https://github.com/Phongxuan123/AI_Project_GR9/pull/13/checks) tracks CI on the final head. Record the verified run URL and SHA with the delivery report.
