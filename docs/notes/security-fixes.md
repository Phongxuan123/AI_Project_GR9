# Lab 07 security plan

- [x] Fast-forward main and create `sec/scan-and-fix` from `4e30690`.
- [x] Record baseline at `4e30690`: install, 99 server tests, 23 client tests, 9 hook tests, 5 E2E, both typechecks and build passed. Baseline npm audit reported five high package entries.
- [x] Run Semgrep 1.188.0 with the auto ruleset: 261 rules, 104 targets and 2 findings, both mutable action refs. [Read-only source review](ai-security-review.md).
- [ ] Triage findings and document checks for authorization, passwords, secrets, unsafe rendering and error handling.
- [ ] Add regression tests before fixes for full action pins, bounded contract inputs, API headers and the error boundary.
- [ ] Review dependency updates, add the security CI job and document agent security rules.
- [ ] Run independent checks, record evidence and open one PR.

The lab uses defensive source review, configuration assertions, bounded schema tests and ordinary API responses to verify the changes. Access control remains a known constraint of the simulated v1 workflow.
