## What

- Split the Contracts workspace into a form, filter, status badges, table, escrow controls and dispute form. Use the existing API for listing, creating, editing, deleting, signing, funding, releasing and disputing.
- Add Tailwind v4, shared design tokens, loading/error/empty states, and a status filter.
- Add the keyboard E2E and an API-based Vietnamese demo seed with a three-minute runbook.

## Why this option

Option A scored **11/12**, compared with **8/12** for B. The filter and compact rows make status and value easy to compare. Stacked escrow cards carry the useful part of B into the mobile layout. The existing browser tests depend on contract rows remaining inside a table.

## Screenshots

| Design | Desktop · 1280 px | Mobile · 375 px |
| --- | --- | --- |
| Before | [Baseline](/Phongxuan123/AI_Project_GR9/blob/feat/ui-contracts/docs/ui/before.png) | |
| Option A | [Filtered list](/Phongxuan123/AI_Project_GR9/blob/feat/ui-contracts/docs/ui/option-a.png) | [Filtered list](/Phongxuan123/AI_Project_GR9/blob/feat/ui-contracts/docs/ui/option-a-mobile.png) |
| Option B | [Delivery cards](/Phongxuan123/AI_Project_GR9/blob/feat/ui-contracts/docs/ui/option-b.png) | [Delivery cards](/Phongxuan123/AI_Project_GR9/blob/feat/ui-contracts/docs/ui/option-b-mobile.png) |
| Final | [Real data](/Phongxuan123/AI_Project_GR9/blob/feat/ui-contracts/docs/ui/final-desktop.png) | [Real data](/Phongxuan123/AI_Project_GR9/blob/feat/ui-contracts/docs/ui/final-mobile.png) |

[Friendly error with the API process stopped](/Phongxuan123/AI_Project_GR9/blob/feat/ui-contracts/docs/ui/error-state.png)

## Responsive and accessibility

- [x] 375 × 667 without page overflow, including a visible dispute form.
- [x] Created, signed, funded and released a milestone with the keyboard. Focus was visible on each visited control.
- [x] Verified visible labels and accessible control names. The minimum measured text contrast was 4.63:1.
- [x] Lighthouse Accessibility **100/100 desktop**, **100/100 at 375 px**. [Desktop JSON](/Phongxuan123/AI_Project_GR9/blob/feat/ui-contracts/docs/ui/lighthouse-desktop.json) · [Mobile JSON](/Phongxuan123/AI_Project_GR9/blob/feat/ui-contracts/docs/ui/lighthouse-mobile.json)
- [x] Verified the client shows a friendly error and Retry control when the API is stopped.

## Not changed

`server/`, CI, hooks, Playwright configuration and all existing test files have an empty diff against `main`.

## Checks

- Baseline on `main`: 99 server tests, 17 client tests, 4 E2E tests.
- Final clean install succeeded. `npm test`: 99 server, 23 client. `npm run test:hooks`: 9 passed. `npm run test:e2e`: 5 passed (4 existing, 1 new). Both TypeScript checks and the production build passed.
- The six new client assertions started at four red and two green. All six passed after integration. Temporary mutations to the filter, error state, Retry, deposit label and button role were caught.
- Browser create, edit and delete returned HTTP 201, 200 and 204. Each result survived reload. A second demo seed run left all four sample contracts unchanged.

## AI usage

Hai phương án do trợ lý AI viết từ design prompt, không dùng v0/Bolt/Lovable. Claude provided the lab brief and coordination. Codex implemented the UI, tests and docs, then checked the layout and data flow in Chrome. Lighthouse exposed confirmation label mismatches despite the initial category score of 100. The button text was corrected and the audits were rerun. The keyboard spec's first click-handler check included React's event-delegation container. It now checks app content and still checks all control names.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_0161dE8icQYsVPLMwryt4yeY
