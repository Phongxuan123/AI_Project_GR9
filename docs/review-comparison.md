# Lab 08 review comparison

## Setup

| PR | Stories and measured scope | Historical base → head |
| --- | --- | --- |
| [#8](https://github.com/Phongxuan123/AI_Project_GR9/pull/8) | US-04, with the atomic deposit change. Four production files, +183/−12. | `4cb304a` → `589d5ed` |
| [#10](https://github.com/Phongxuan123/AI_Project_GR9/pull/10) | US-05 dispute workflow. Four production files, +140/−16. | `c67728d` → `51e974a` |

The review used the requested three-dot diffs within `server/src` and `client/src`, excluding test files. Codex examined those diffs against the PRD, then committed [its seven findings](review-comparison/codex-findings.md) at `adf2c96) before opening [Claude's ten findings](review-comparison/claude-findings.md). The Claude record preserves the observations apart from the detailed C2 reproduction description, which is summarized defensively. Evidence combines read-only historical checks and isolated client assertions against application code from main at `4aef630`.

## Adjudication

The verdict covers the claim as stated or the narrower, evidenced part identified in the last column. A finding can be valid at the historical head and already addressed on main. The two concurrency comments retain an unverifiable verdict for runtime behavior. The current database guards were inspected and no concurrent reproduction was run.

| ID | Reviewer | Category | Verdict | Severity | Found by | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| X1 | Codex | ux | Valid | M | Codex | PR #8 updates the shared error after the list call, with null on a successful operation. The main probe shows a failing refresh as a visible alert because the two error states are now separate. |
| X2 | Codex | ux | Valid | M | Codex | Historical `Confirm as farmer` differs from the accessible phrase `Confirm milestone N as farmer`. The main probe confirms that the full name is now visible. |
| X3 | Codex | performance | Valid | L | Codex | Confirm returns a contract. The main probe observed GET, successful POST and another full-list GET. This verifies the extra request, without estimating its latency. |
| X4 | Codex | correctness | Valid | M | Both (C4) | The nullable Prisma result is asserted non-null before serialization at both heads and on main. This verifies the unhandled null branch, without establishing external reachability. |
| X5 | Codex | ux | Valid | M | Both (C1) | A mocked 503 displayed an alert on main. The reason input disappeared and reopened empty. The POST body contained the typed reason. |
| X6 | Codex | ux | Valid | M | Codex | The main probe kept a single request pending and observed that Submit remained enabled. |
| X7 | Codex | correctness | Unverifiable | H | Both (C2) | The historical concern is the missing write-time eligibility guard. Main now has transactional predicates. Runtime concurrency outcome is unmeasured. |
| C1 | Claude | ux | Valid | M | Both (X5) | Same rejected-request probe. The alert survives and the form draft does not. |
| C2 | Claude | correctness | Unverifiable | H | Both (X7) | Historical concern recorded separately from the guarded implementation on main. Recorded as unmeasured for the runtime comparison. |
| C3 | Claude | correctness | Valid | M | Claude | For the status guard claim, PR #8 checks signed status before writing by milestone ID. Main includes signed status in the write predicate. The extra suggestion of blocking confirmation on discontinued milestones is not an explicit US-04/05 requirement. |
| C4 | Claude | correctness | Valid | L | Both (X4) | A null result reaches the serializer without a check. The two reviewers rated the same finding differently. |
| C5 | Claude | api-design | Valid | L | Claude | The conditional deposit update checks status as well as amount. Its zero-count branch always reports the total-limit error. Both message sites are present at the historical head. |
| C6 | Claude | correctness | Invalid | L | Claude | Client and schema use the same length semantics. The historical JSON parser defaults to 100 KiB, and even six escaped bytes per unit for 500 units fit the budget. Main now declares the same cap explicitly. No mismatch was shown. |
| C7 | Claude | tests | Invalid | M | Claude | The combined comment says there is no API-error test. PR #10 already has a test for a rejected dispute and its server alert. It leaves the retained-draft assertion uncovered. |
| C8 | Claude | ux | Valid | L | Claude | The main probe found Confirm on a disputed milestone while Release was hidden. The UI could explain that confirmation does not unblock the dispute. |
| C9 | Claude | api-design | Invalid | L | Claude | A resolution route is absent by design. The PRD deliberately defers who resolves disputes and gives no resolution acceptance criterion. |
| C10 | Claude | security | Valid | L | Claude | The request-provided party is the documented v1 identity model. Counted as a deployment risk, not an accidental deviation from this story. |

## Metrics

Precision uses all comments in the denominator, including unverifiable ones. Matching valid findings X4/C4 and X5/C1 each count once in the deduplicated total. Neither H-rated comment was counted as a runtime-confirmed finding.

| Metric | Codex | Claude | Combined |
| --- | ---: | ---: | ---: |
| Comments | 7 | 10 | 17 |
| Valid comments | 6 | 6 | 12 |
| Invalid comments | 0 | 3 | 3 |
| Unverifiable comments | 1 | 1 | 2 |
| Precision | 85.7% | 60.0% | 70.6% |
| Valid high-severity comments | 0 | 0 | 0 |
| Valid findings exclusive to these reviewers | 4 | 4 | 8 |
| Shared valid findings | 2 | 2 | 2 |
| Deduplicated valid findings | 6 | 6 | 10 |
| Review elapsed | 0.79 min, measured | About 25 min, reported | Different timing methods |
| Valid per 10 min | 75.9, arithmetic extrapolation | — | — |

The elapsed interval is under one minute, so the normalized rate is particularly sensitive to this single run and has no comparison rate for Claude.

| Category | Codex comments / valid | Claude comments / valid |
| --- | ---: | ---: |
| correctness | 2 / 1 | 4 / 2 |
| security | 0 / 0 | 1 / 1 |
| performance | 1 / 1 | 0 / 0 |
| readability | 0 / 0 | 0 / 0 |
| tests | 0 / 0 | 1 / 0 |
| api-design | 0 / 0 | 2 / 1 |
| ux | 4 / 4 | 2 / 2 |
| docs | 0 / 0 | 0 / 0 |

## Tool baseline

Each historical head was placed in a separate checkout and installed with its own lockfile. `tsc --noEmit -p server` and `tsc --noEmit -p client` passed on both `589d5ed` and `51e974a`. TypeScript reported zero diagnostics and caught 0 of the 10 deduplicated valid findings.

The [source assertions](review-comparison/verify/check-source.mjs) completed, and the [client verification suite](review-comparison/verify/contracts-observations.test.tsx) passed 6/6 on main's production code. The tests record observations, including existing behavior that could be improved. They are outside the normal test globs. From the repository root, run:

```sh
node docs/review-comparison/verify/check-source.mjs
npx vitest run --config docs/review-comparison/verify/vitest.config.ts
```

## Examples

- **Only Codex found X1.** The test divides one user action into its successful POST and its failed follow-up GET. Claude covered what happens when the mutation fails (C1), but its findings did not address errors from the separate refresh.
- **Only Claude found C5.** The atomic deposit update uses the right write guard, yet reports a misleading cause when that guard fails for status. Codex identified no API-design issues in this pass and did not compare that predicate with each message branch.
- **C6 sounded plausible.** A text cap, byte cap and database field can disagree. In this case both UI and schema count the same string units. Evaluating the JSON size against the actual parser limit resolves the concern.

## Heuristics

1. Review both mutation and refresh outcomes explicitly. The two reviewers found complementary bugs in X1 and X5/C1.
2. Verify suspected API issues against every condition and error path. C5 was valid, while C9 would extend the accepted product scope.
3. Count network calls before describing overhead. X3 had one additional collection request; this experiment does not quantify its cost.
4. Check existing assertion coverage before saying a case is absent. C7's error-alert assertion already existed, while the retained-draft assertion was missing.
5. Keep type checks and behavior checks in the review. All four historical typechecks passed while the adjudication found 10 valid distinct issues.

## Limitations

There was no human reviewer. The sample covers two PRs. Both reviewers are AI assistants interpreting the same project context, so their judgments cannot be assumed independent. Claude only read diffs. Codex used a measured interval while Claude supplied an approximate elapsed reading time. The current branch differs from both reviewed heads, so dynamic checks on main are paired with historical inspection. The concurrency finding remains outside the runtime evidence.

## Team review checklist

- Freeze the base/head diff and list the relevant acceptance criteria.
- Inspect authorization, state guards, null values and error branches before commenting.
- Verify an ordinary success, a failure and a boundary case at the appropriate layer.
- For UI work, check visible text, accessible names and what happens to input after failures.
- Count network requests and inspect payload limits before making performance claims.
- Read existing tests, then record missing assertions and deduplicate findings.
- Report unknowns separately and keep typecheck results with the review record.
