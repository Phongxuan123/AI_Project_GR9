# Contracts UI · Lab 06 plan

- [x] Fast-forward `main` and create `feat/ui-contracts` at `6e822a7`.
- [ ] Record the clean baseline with installation, unit/API tests and E2E.
- [x] Add list and card prototypes in `client/src/components/generated/`, each with separate Vietnamese mock data. Capture both at 1280 and 375 px and score them in `docs/ui/`.
- [ ] Commit the new state tests in `client/src/pages/contracts-ui-states.test.tsx` before implementing the behaviour.
- [ ] Install Tailwind v4 in the client, extract design tokens into `client/src/styles/tokens.css`, split the Contracts page into components, and wire the chosen layout to the existing API. Remove unused generated components and mock data. Update `CLAUDE.md`.
- [ ] Add a keyboard and responsive spec in `e2e/responsive-a11y.spec.ts`. Verify the old E2E, audit accessibility, and capture desktop, mobile and offline evidence.
- [ ] Add the API-based demo seed in `scripts/demo-seed.mjs`, its root npm script, the runbook in `docs/demo.md`, and feedback drafts in `docs/ui/mvp-feedback.md`.
- [ ] Run the complete test, build and type-check matrix, test persistence and mutations, and record evidence in `docs/ui/` and `docs/pr/ui-contracts.md`.
- [ ] Open one PR against `main` and verify CI on its head SHA.

The current API, draft-only editing and deletion, and escrow rules stay in place. Server files, existing tests, CI configuration, hooks and Playwright configuration are protected. Table rows and accessible action names are part of the existing UI contract.

## Decisions

- Option A scored 11/12 and Option B scored 9/12. Use A's filter and rows, with B's badges and stacked mobile details. Install Tailwind during the prototype commit so both designs can be captured with the same tokens.
