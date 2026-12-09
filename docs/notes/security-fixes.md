# Lab 07 security plan

- [x] Fast-forward main and create `sec/scan-and-fix` from `4e30690`.
- [x] Record baseline at `4e30690`: install, 99 server tests, 23 client tests, 9 hook tests, 5 E2E, both typechecks and build passed. Baseline npm audit reported five high package entries.
- [x] Run Semgrep 1.188.0 with the auto ruleset: 261 rules, 104 targets and 2 findings, both mutable action refs. [Read-only source review](ai-security-review.md).
- [x] Triage findings and document checks for authorization, passwords, secrets, unsafe rendering and error handling.
- [x] Add regression tests before fixes for action pins, bounded inputs, API headers, the error boundary and escrow writes.
- [x] Resolve patched dependency versions, add the security CI job and document agent security rules.
- [x] Run independent checks and record the evidence.
- [x] Open [PR #14](https://github.com/Phongxuan123/AI_Project_GR9/pull/14). Both jobs passed before the delivery report link was committed.

The delivery handoff records the final head and its verification run.

The lab uses defensive source review, configuration assertions, bounded schema tests and ordinary API responses to verify the changes. Access control remains a known constraint of the simulated v1 workflow.

**Decisions.** The stored-money limit follows Prisma Int; labels and quantities have separate operational caps. The escrow writes now enforce their prerequisites in the database. A broader lifecycle transaction design remains a follow-up. Apply patched overrides only to Prisma Config 6.19.3 and reassess them at the next Prisma upgrade. The audit reports zero, so its CI step gates at high severity. The read-only scan used native Semgrep 1.188.0 on Windows with Python UTF-8 mode.
