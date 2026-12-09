# Codex independent review

The review covered the two specified production diffs against the US-04 and US-05 acceptance criteria, with test files excluded from the diff. Findings were written before opening the second review. Lines refer to the historical PR heads.

| Start (UTC) | End (UTC) | Elapsed |
| --- | --- | ---: |
| 2026-12-09T07:41:47.985Z | 2026-12-09T07:42:35.396Z | 47 s |

| ID | PR | Category | Severity | Historical location | Finding |
| --- | --- | --- | --- | --- | --- |
| X1 | #8 | ux | M | `client/src/pages/contracts-page.tsx:120–125,218–226` | A successful mutation followed by a failed list refresh can silently leave stale controls. The final status update overwrites the refresh error with null. Keep mutation and refresh errors in separate state. |
| X2 | #8 | ux | M | `client/src/pages/contracts-page.tsx:381–391` | The visible confirmation text inserts no milestone number, while the accessible name inserts it between visible words. Use an accessible name that contains the visible label in order, ideally by displaying the full name. |
| X3 | #8 | performance | L | `client/src/pages/contracts-page.tsx:218–226`, `client/src/api/contracts.ts:101–108` | Confirm and release return the changed contract, but the client discards it and waits for a full list fetch. Consider using the returned contract immediately and independently refreshing the list if needed. |
| X4 | #8 | correctness | M | `server/src/routes/contracts.ts:235–237` | The response helper coerces a nullable Prisma result into a required contract. If the read returns no row, serialization throws. Handle the null branch explicitly. |
| X5 | #10 | ux | M | `client/src/pages/contracts-page.tsx:221–240` | A failed dispute leaves an alert but discards the draft reason. Only clear the active draft after a successful result. |
| X6 | #10 | ux | M | `client/src/pages/contracts-page.tsx:443–470` | The dispute form has no pending state. Submit remains available while waiting for a response. Expose the pending state and prevent duplicate submission of the same draft from the UI. |
| X7 | #10 | correctness | H | `server/src/routes/contracts.ts:275–298,319–334` | The release operation has a read-time disputed check, but the final write does not encode that precondition. Put the eligibility check at the transactional write boundary so it holds alongside other escrow writes. |
