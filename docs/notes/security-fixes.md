# Lab 07 security plan

- [x] Fast-forward main and create `sec/scan-and-fix` from `4e30690`.
- [ ] Record the unchanged baseline suite and collect fresh Semgrep, npm audit and source-review evidence.
- [ ] Triage findings and document checks for authorization, passwords, secrets, unsafe rendering and error handling.
- [ ] Add regression tests before fixes for full action pins, bounded contract inputs, API headers and the error boundary.
- [ ] Review dependency updates, add the security CI job and document agent security rules.
- [ ] Run independent checks, record evidence and open one PR.

The lab uses defensive source review, configuration assertions, bounded schema tests and ordinary API responses to verify the changes. Access control remains a known constraint of the simulated v1 workflow.
