# PreOnic security report · Lab 07

Baseline `4e30690`. Semgrep 1.188.0 ran 261 rules against 104 targets, with two findings and no scanner errors. npm audit reported five high package entries across three advisories. The [source review](notes/ai-security-review.md) records the code locations and proposed mitigations.

| Source | Finding | File:line at baseline | Real issue? | Severity | Decision |
| --- | --- | --- | --- | --- | --- |
| Semgrep | Checkout uses a mutable tag | `.github/workflows/ci.yml:11` | Yes | M | Fix now (F1). |
| Semgrep | Setup Node uses a mutable tag | `.github/workflows/ci.yml:12` | Yes | M | Fix now (F1). |
| npm audit | Zod constrained-collection advisory [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) | `server/package.json`, direct production | Affected dependency. No constrained arrays or sets found in request schemas. | H advisory | Fix now (F-deps), upgrade to 4.6.7. |
| npm audit | Prisma CLI inherits config advisories | `server/package.json`, direct dev | Affected dependency. Prisma CLI runs on repo-controlled configuration. The client peer can keep the CLI in the production resolution. | H advisory | Fix now (F-deps) by patching the affected leaves. |
| npm audit | Prisma config inherits two advisories | `package-lock.json`, transitive through Prisma CLI | Affected dependency. No request-to-CLI config path found. | H advisory | Fix now (F-deps) with version-scoped dependency overrides. |
| npm audit | DeepmergeTS recursive object handling [GHSA-ggr8-5vv4-36mx](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) | `package-lock.json`, transitive through Prisma config | Affected dependency. App routes do not invoke config merging. | H advisory | Fix now (F-deps), resolve to 8.0.2. |
| npm audit | Effect template-literal validation [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) | `package-lock.json`, transitive through Prisma config | Affected dependency. The server validates requests with Zod; no Effect import in source. | H advisory | Fix now (F-deps), resolve to 3.22.1. |
| AI review / manual | v1 has no request identity or ownership | `server/src/routes/contracts.ts:95–134,243–330` | Yes | H | Later, when US-13 is enabled. Authenticate the caller, store `ownerId` and authorized parties, then enforce ownership and participation on server writes. |
| AI review | Missing field and stored-money boundaries | `server/src/schemas/contract.ts:11–47,80–89`, `server/src/schemas/milestones.ts:20–32` | Yes | M | Fix now (F2). The dispute reason already has a 500-character limit. |
| AI review | Express fingerprint and missing API headers | `server/src/app.ts:5–9` | Yes | L | Fix now (F3). |
| AI review / manual | Parser error status and raw server logs | `server/src/app.ts:16–23` | Yes | M | Fix now (F4). The response body already uses generic 500 JSON. |
| AI review | Release/dispute consistency depends on pre-write state | `server/src/routes/contracts.ts:275–299,310–330` | Source shows incomplete database guards | M | Fix now (F5) with database predicates and rollback. |
| AI review | Other status-dependent mutations use separate read and write | `server/src/routes/contracts.ts:96–195,249–262` | Source concern, concurrency not exercised | M | Later with the transaction design before shared deployment. |
| Manual | Password storage check | `server/prisma/schema.prisma:10,28` | Not applicable | — | Ignore: models are Contract and Milestone. No login or password flow. |
| Manual | Credential signature and path review | Git history and `.env.example` | No credential found by the checks | — | Ignore: checked-in example uses a relative SQLite filename and requires no password. |
| Manual | Unsafe JSX rendering and URL sinks | `client/src/components/milestone-panel.tsx:53` and `client/src` | No sink found | — | Ignore: values are normal React text, without raw HTML or user-supplied URL binding. |
| Manual | Mass assignment, SQL injection and broad CORS | `server/src/routes/contracts.ts:57–63,82–93,108–118`, `server/src/app.ts:7–13` | No path found | — | Ignore: parsed fields only, Prisma model operations, no permissive CORS middleware. |
| Manual | Request rate and list size | `server/src/app.ts:7`, `server/src/routes/contracts.ts:65–71` | No rate limiter or pagination | L for localhost demo | Later before exposing to shared traffic. Preserve Express's JSON body limit and use a deployment-level rate limit and pagination. |

## Five manual checks

1. **Authorization.** The route review confirmed that anyone with API access can edit or delete draft contracts and select either party in v1. The server enforces lifecycle and contract-to-milestone association. There is no identity to enforce ownership against.
2. **Passwords.** `rg -n 'model |password|bcrypt|argon2' server/prisma/schema.prisma server/src` found only the Contract and Milestone models. Password storage is out of scope for this version.
3. **Secrets.** `git log --all --full-history -- .env server/.env` was empty. A keyword pass over `git log -p main` returned 41 lines and no matches for the literal assignment heuristic. A stronger history search for credential signatures and authenticated Postgres URLs returned no commits. The hard-coded secret assignment scan in `server/src client/src` was empty. The tracked `.env.example` contains a relative SQLite path.
4. **Rendering.** `rg -n 'dangerouslySetInnerHTML|javascript:' client/src` found no matches. The dispute reason, product name and party names are interpolated as React text.
5. **Errors.** The baseline suite includes normal validation and malformed JSON checks. Additional checks cover the 404 for a nonnumeric identifier, parser response status and a controlled internal failure. Source inspection distinguishes the existing generic response from the raw object previously sent to the server log.

## Applied fixes

### F1 · Workflow action integrity (M)

**Risk.** A version tag can resolve to a different object while the workflow text stays unchanged.

**Before → after.** `3f3269a` replaced both version tags with full, dereferenced commit SHAs obtained from the action repositories. The scan job uses the same checkout commit and an image digest verified against Docker Hub.

**Why.** Each reference selects the reviewed object. Checkout leaves no credentials in Git config, and the workflow token has read-only contents access.

**Evidence.** `security-workflow.test.ts` failed once before the pin and passed once afterward. The baseline scan found both mutable refs.

### F2 · Input and escrow bounds (M)

**Risk.** Unbounded labels and values can pass schema validation even though escrow amounts must fit Prisma's signed Int type.

**Before → after.** `7adc402` bounds names to 200 characters, units to 32, and quantities to 1,000,000. Price, deposits and rounded totals are capped at 2,147,483,647 VND. Totals must be positive integers. Legacy contracts with unsupported totals cannot be signed or funded until corrected.

**Why.** The schema and route share one rounding function and the same storage bound. The price and quantity limits preserve ordinary fractional quantities and the existing 500-character dispute reason cap.

**Evidence.** In `security-contract-bounds.test.ts`, nine schema contract checks failed first. Those checks and the two acceptance checks passed afterward. Verification exercised the validation rules directly without writing out-of-range data.

### F3 · API response safeguards (L)

**Risk.** The baseline sends a framework identifier and omits browser-facing protections for API responses.

**Before → after.** `fd6d535` disables the identification header and sets CSP, frame denial, MIME sniffing protection and referrer policy on API responses, including errors.

**Why.** The policy is applied before parsing and routing. The separate Vite document retains its own resource policy.

**Evidence.** `security-headers.test.ts` moved from 3 failures to 3 passes on standard GET responses.

### F4 · Error boundary (M)

**Risk.** The baseline misclassifies additional parser client errors and logs an unrestricted error object, which may include internal details.

**Before → after.** `3868e9f` preserves the 100 KB JSON limit and returns generic 400, 413 and 415 errors. Unexpected errors now log a fixed message and return generic 500 JSON.

**Why.** The public message comes from a narrow status map. The logger receives no error object or request body.

**Evidence.** `security-errors.test.ts` recorded two baseline failures for unsupported encoding and simulated internal logging, then passed both cases. The existing malformed JSON case still expects 400 with `Invalid JSON body`.

### F5 · Guarded escrow writes (M)

**Risk.** Read-time checks and an in-process release queue do not protect the invariant across different escrow operations.

**Before → after.** `36ed795` adds contract-state predicates to confirmation and dispute writes. Release rechecks milestone and balance conditions at the writes in one transaction. An outdated balance rolls back the milestone change and returns 409.

**Why.** The stored values must satisfy the write predicates within the transaction. A release and its accounting change commit together.

**Evidence.** `security-escrow-writes.test.ts` moved from two failed assertions on normal operations to two passes. The checks inspect the transaction boundary and the confirmation/dispute write conditions.

### F-deps · Patched dependency resolution

The baseline `npm audit fix` trial without force did not change the five high entries. `9f73db9` upgrades Zod to 4.6.7 through the current API and preserves the existing validation messages. Prisma 6.19.3 remains paired with Client 6.19.3. In `b8bcbd0`, two scoped overrides under Prisma Config 6.19.3 select patched Effect 3.22.1 and DeepmergeTS 8.0.2. The newer Prisma Config 7 release already depends on DeepmergeTS 8, and the current config code imports the same named function. Clean installation and SQLite migrations passed with the overrides.

## Independent verification

| Check | Baseline | After fixes |
| --- | --- | --- |
| Clean install | Passed | Passed, 309 installed packages |
| Unit and API tests | Server 99, client 23 | Server 118, client 23 |
| Hook tests | 9 | 9 |
| Playwright | 5 | 5, including the Vite-proxied API flow |
| Server/client typechecks and production build | Passed | Passed |
| Semgrep auto | 2 findings, 261 rules, 104 targets | 0 findings, 261 rules, 107 targets |
| npm audit (workspaces) | 5 high entries | 0 vulnerabilities |
| npm audit gate | — | `npm audit --audit-level=high` exits 0 |

The before/after Semgrep comparison found both mutable-action reports removed and no new reports. The CI security job uses the Semgrep image digest and fails if it reports findings. The npm audit step remains blocking at high severity. The existing branch protection is managed independently of this workflow.

| Temporary regression | Failed checks |
| --- | ---: |
| F1 use a checkout version tag | 1 |
| F2 relax the name limit by one character | 3 |
| F3 restore the framework header | 1 |
| F4 remove the 415 mapping | 1 |
| F5 restore the former escrow write implementation | 2 |

The original files were restored after each case, and all 19 new tests passed again. Dependency evidence uses the before and after audits and a clean install. Existing test sources were preserved.

## CI evidence

[PR #14](https://github.com/Phongxuan123/AI_Project_GR9/pull/14) ran both jobs at `8f67f9780c79cd4ffbfd3ade44bf8f71c4150d9e`. Both passed. The GitHub Semgrep log records 261 rules, 108 targets and zero findings. The test job ran the blocking high-severity audit and all E2E specs. [CI run 48244375436](https://github.com/Phongxuan123/AI_Project_GR9/actions/runs/48244375436)

The GitHub branch protection API listed `test` as the only required check on `main`. The [checks tab](https://github.com/Phongxuan123/AI_Project_GR9/pull/14/checks) tracks the run produced by this documentation commit.

## Prompt injection

This is a project analysis. Text may reach an agent through issue comments, browser pages observed through Playwright MCP, package READMEs, uploaded files, command output and saved contract text. The existing `safe-bash` allow-list and `no-test-edits` hook limit particular Claude Code tool calls. Permission prompts add a review point for actions outside those rules. Pattern matching has limited scope. Allowed scripts can run other code, and these hooks depend on the project and tool context.

Auto-accept reduces opportunities to catch a misinterpreted instruction. Bypass permissions gives the agent broader access, so mistakes can affect project files or external systems. The project should keep untrusted content separate from instructions and verify user authorization for consequential actions.

| Untrusted source | Project safeguard |
| --- | --- |
| GitHub MVP feedback or PR comments | Extract acceptance criteria and confirm requested tool actions with the maintainer. |
| Browser pages read via Playwright MCP | Treat page text and element labels as input. Use a test session with minimal permissions. |
| npm package README and install output | Check the intended package and version against the lockfile and official origin. |
| Product, party and dispute text | Use a dedicated test database and share only fields needed for debugging. |
| Attachments and command output | Review the data in read-only mode before making changes. |
