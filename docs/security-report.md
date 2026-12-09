# PreOnic security report · Lab 07

Baseline `4e30690`. Semgrep 1.188.0 ran 261 rules against 104 targets, with two findings and no scanner errors. npm audit reported five high package entries across three advisories. The [source review](notes/ai-security-review.md) records the code locations and proposed mitigations.

| Source | Finding | File:line at baseline | Real issue? | Severity | Decision |
| --- | --- | --- | --- | --- | --- |
| Semgrep | Checkout uses a mutable tag | `.github/workflows/ci.yml:11` | Yes | M | Fix now (F1). |
| Semgrep | Setup Node uses a mutable tag | `.github/workflows/ci.yml:12` | Yes | M | Fix now (F1). |
| npm audit | Zod constrained-collection advisory [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) | `server/package.json`, direct production | Affected dependency. No constrained arrays or sets found in request schemas. | H advisory | Try v4 migration preserving response messages (F-deps). |
| npm audit | Prisma CLI inherits config advisories | `server/package.json`, direct dev | Affected dependency. Prisma CLI runs on repo-controlled configuration. The client peer can keep the CLI in the production resolution. | H advisory | Evaluate supported upgrades (F-deps). |
| npm audit | Prisma config inherits two advisories | `package-lock.json`, transitive through Prisma CLI | Affected dependency. No request-to-CLI config path found. | H advisory | Evaluate supported upgrades (F-deps). |
| npm audit | DeepmergeTS recursive object handling [GHSA-ggr8-5vv4-36mx](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) | `package-lock.json`, transitive through Prisma config | Affected dependency. App routes do not invoke config merging. | H advisory | Evaluate supported upgrades (F-deps). |
| npm audit | Effect template-literal validation [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) | `package-lock.json`, transitive through Prisma config | Affected dependency. The server validates requests with Zod; no Effect import in source. | H advisory | Evaluate supported upgrades (F-deps). |
| AI review / manual | v1 has no request identity or ownership | `server/src/routes/contracts.ts:95–134,243–330` | Yes | H | Later, when US-13 is enabled. Authenticate the caller, store `ownerId` and authorized parties, then enforce ownership and participation on server writes. |
| AI review | Missing field and stored-money boundaries | `server/src/schemas/contract.ts:11–47,80–89`, `server/src/schemas/milestones.ts:20–32` | Yes | M | Fix now (F2). The dispute reason already has a 500-character limit. |
| AI review | Express fingerprint and missing API headers | `server/src/app.ts:5–9` | Yes | L | Fix now (F3). |
| AI review / manual | Parser error status and raw server logs | `server/src/app.ts:16–23` | Yes | M | Fix now (F4). The response body already uses generic 500 JSON. |
| AI review | Release/dispute consistency depends on pre-write state | `server/src/routes/contracts.ts:275–299,310–330` | Source shows incomplete database guards | M | Address database predicates around escrow writes. |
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
