## What

Add defensive checks to PreOnic's contract API, harden workflow dependencies and run Semgrep and dependency auditing in CI.

## Findings summary

- Semgrep found two mutable action refs. Both were confirmed and pinned.
- npm audit reported five affected package entries across three advisories. Source review found no request path to the affected Prisma CLI features or Zod collection schemas. The installed versions are patched.
- Source review identified four app hardening changes, the known v1 ownership constraint and a remaining state-transition consistency concern. Manual review found no checked-in credential, unsafe JSX sink, raw SQL path or permissive CORS middleware. See [triage](/Phongxuan123/AI_Project_GR9/blob/sec/scan-and-fix/docs/security-report.md).

## Fixes

| Fix | Severity | Commit |
| --- | --- | --- |
| F1 · Pin checkout and setup-node | M | `3f3269a` |
| F2 · Bound contract inputs and integer-VND amounts | M | `7adc402` |
| F3 · Add API response protections | L | `fd6d535` |
| F4 · Return expected parser statuses and sanitize logs | M | `3868e9f` |
| F5 · Guard release, confirmation and dispute writes | M | `36ed795` |
| F-deps · Upgrade Zod and patch Prisma config transitives | H advisories | `9f73db9`, `b8bcbd0` |

## Evidence and checks

- 17 new defensive assertions failed at their respective pre-fix stages and pass on the final code. Two acceptance cases were already green. Tests cover action pinning, input bounds, API headers, parser status, internal logging and escrow write guards.
- Semgrep 1.188.0 with the automatic ruleset went from two findings to zero. npm audit went from five high entries to zero.
- Clean install, server 118, client 23, hook tests 9 and E2E 5 passed. Both workspace typechecks and the production build passed.
- Existing test files, hooks and Playwright config were preserved.

## Known risks left

The local v1 API has no authenticated owner or party identity. Ownership and participant checks belong with US-13. Broader lifecycle transaction guards and request throttling are tracked in the report before shared deployment.

## AI usage

Claude coordinated the lab brief. Codex carried out the source review, defensive tests, fixes and local verification. The report uses observed test and scan results and distinguishes static concerns from regression evidence.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_0161dE8icQYsVPLMwryt4yeY
