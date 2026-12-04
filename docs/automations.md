# Automations

Two automations live in `.claude/` and are committed, so every team member gets them by pulling the repo. A third item (`.mcp.json`) connects the Playwright MCP server (Lab 05 Part D).

| # | Automation | Type | File |
|---|------------|------|------|
| 1 | `/test-and-fix` | slash command | `.claude/commands/test-and-fix.md` |
| 2 | `test-writer` | subagent | `.claude/agents/test-writer.md` |
| - | Playwright MCP | MCP server (pinned `0.0.86`) | `.mcp.json` |
| - | path guard (shared by 1 and 2) | hook script + tests | `.claude/hooks/guard.mjs`, `guard.test.mjs` |

## How we chose them (Part A)

What we asked the agent to do again and again in Labs 03-04 (from the commit history and the PR notes in `docs/pr/`):

| Repeated task | Where it happened | Chosen? |
|---------------|-------------------|---------|
| Run the tests, fix what fails in the source, run again (and never "fix" the test) | every story in Lab 03 and Lab 04: US-02, US-03, US-04, the two Lab 03 bugs | **Yes** -> `/test-and-fix` |
| Write the failing acceptance-criteria tests before the code (test-first) | US-02, US-03, US-04 (`test: ... (failing)` commits) | **Yes** -> `test-writer` |
| Write the PR description from the diff and the notes | `docs/pr/` for 4 PRs | no (a template is enough) |
| Check the main flow in a browser after a UI change | US-01, US-03, US-04 | covered by the Playwright MCP |

The loop in `/test-and-fix` needs a rule that a plain "run npm test" does not have (never touch tests), and `test-writer` needs a limit on what it may write, so both have a real safety design and neither is just "run the tests".

## 1. `/test-and-fix` (slash command)

**Goal.** Replaces the loop "run the tests and the type check, read the failures, fix the code, run again". The one mistake we want to avoid is an agent that makes a test pass by editing the test or special-casing the data.

**Design.**
- Type: slash command (a command file, not a skill, because it needs no extra files and a human starts it).
- Input: optional test file or pattern (`$ARGUMENTS`), e.g. `server/tests/us-05-dispute.test.ts`.
- Steps: `npm test`, then `tsc --noEmit` for server and client; E2E only when asked or when a `client/` page changed. For every failure it must decide first: source bug -> fix it; test looks wrong or contradicts `docs/PRD.md` -> stop and explain. At most 3 rounds. It never commits.
- Output: table of failures and fixes, the files changed, what could not be fixed.
- Tools (`allowed-tools`): `Bash(npm test *)`, `Bash(npm run test:e2e *)`, `Bash(npx tsc *)`, `Read`, `Grep`, `Glob`, `Edit`. Nothing else is pre-approved, so any other command still asks for permission.

**How to run it.**
```
/test-and-fix                                     # whole suite + type check
/test-and-fix server/tests/us-05-dispute.test.ts  # one file (the command turns it into npm test -w server -- tests/us-05-dispute.test.ts)
/test-and-fix e2e                                 # include the E2E suite
```

**Before vs. after.**

| | Manual / plain prompt | With `/test-and-fix` |
|---|---|---|
| What one round runs (timed on a Linux container, Dec 2026) | `npm test` 10.8 s + `tsc` server 2.3 s + `tsc` client 2.9 s, typed and read by hand each round | the same commands in one go: about 16 s of machine time, no typing |
| Test-protection | by prompt only, repeated in every request | the same text every time **plus** a hook that blocks the edit |
| Time saved per story, and how many extra rounds | **to be measured by the team**, see "Verification by another member" below | |

We did not invent a before/after figure: the numbers in the first row are real timings of the commands; the human time and quality comparison needs one real run by a team member.

**Safety.**
- It must not edit tests, `e2e/`, `.env*`, `*.db`, CI files, `playwright.config.ts` or the hook scripts. Enforced by a **PreToolUse hook** (`guard.mjs no-test-edits`) declared in the command's frontmatter: the hook gets the path of every Edit/Write and exits with code 2 to block it. 9 unit tests in `.claude/hooks/guard.test.mjs` (run by `npm run test:hooks` and in CI) cover allowed paths, blocked paths, backslash paths, `..` paths, `.env.example`, and a hook input that cannot be parsed (it blocks).
- A second hook (`guard.mjs safe-bash`) on the command's Bash calls allows only `npm test`, `npm run test:e2e`, `npx tsc --noEmit -p server|client` and read-only `git status|diff|log|show`, with no shell operators. Options are checked one by one against a fixed list (a review of this change found that allowing any `--option` let `git diff --output=<file>` overwrite a file, so now only `--stat`, `--name-only` and similar are accepted; `--output`, `--ext-diff`, `--format`, `--config`, `--reporter`, `--outputFile` are refused). So `sed -i`, redirects, `git push`, `git restore` and chained commands are refused (added after the first real run found that the Edit/Write hook alone left `sed -i` open).
- Max 3 rounds, so it cannot loop forever. It never commits or pushes.
- **Known gaps (honest list).** (1) The Bash allow-list is a pattern match, not a sandbox: an allowed command such as `npm test` runs the repo's own test scripts, so anything those scripts do is allowed. (2) A hook that crashes or times out does not block by default in Claude Code, so we also rely on the guard failing closed for bad input. (3) Hooks that come from project files run only after the workspace trust prompt for the folder has been accepted (the Claude Code docs say this for project subagents); in an untrusted folder the guard does not run.

## 2. `test-writer` (subagent)

**Goal.** Starts every story the test-first way: it turns the acceptance criteria of one story in `docs/PRD.md` into failing tests, so the implementation step can be done against tests nobody adapted afterwards.

**Design.**
- Type: subagent, because the job has one clear role and its own context (it reads the PRD, `CLAUDE.md` and an existing test file, and returns only a short report).
- Tools: `Read, Grep, Glob, Write, Edit, Bash`. `Write` and `Edit` are needed to create test files, so they are limited by hooks (below); `Bash` is limited to an allow-list.
- Output: new test files plus a table `AC -> test -> failing reason` and open questions. It must see the tests fail **for the right reason** (missing route, not a typo).
- Rules it must follow come from `CLAUDE.md`: assert the status **and** the body, check that nothing changed after a rejected request, cover the error path of every criterion.

**How to run it.**
```
Use the test-writer subagent to write the tests for US-05.
@agent-test-writer write the failing tests for US-05
```

**Before vs. after.**

| | Manual | With `test-writer` |
|---|---|---|
| Output | a person (or the main agent) reads the PRD and writes tests; error paths are often forgotten | one test at least per AC and per error path, in the repo's style |
| Real result in this repo | | the US-05 test file has 20 tests (all red before the route existed, all green after) and 5 hand-made mutations of the new route were each caught, see `docs/pr/us-05.md` |
| Time saved | **to be measured by the team** | |

**Safety.**
- It may write **only test files**: a PreToolUse hook (`guard.mjs tests-only`) blocks any Write/Edit outside `server/tests/`, `e2e/`, `client/src/test/` and `client/src/**/*.test.*|spec.*`; `.db` files are blocked too.
- Its `Bash` is on an allow-list (`guard.mjs safe-bash`): only `npm test`, `npm run test:e2e`, `npx tsc --noEmit -p server|client`, `npx vitest run` and read-only `git status|diff|log|show`. Commands on the list are approved by the hook itself, so the subagent can run its own new test without a prompt (the first real run, in headless mode, could not run `npm test -w server -- tests/products.test.ts` before this). Any shell operator (`; & | < > $ ( )` and backticks) is rejected, so commands cannot be chained or redirected, and `sed -i`, `git push`, `npm install`, `rm` are all refused. The unit tests include these cases.
- It does not commit.
- Known gap: the hooks run only after the project folder is trusted in Claude Code; if hooks are skipped the subagent still has `Write`/`Edit`, so review `git status` after it runs.

## 3. Playwright MCP server (`.mcp.json`)

Added as in the lab: `claude mcp add --scope project playwright -- npx @playwright/mcp@0.0.86`. We **pinned the version** (the lab text uses `@latest`) because an MCP server runs code on the developer's machine and an unpinned package can change under us. It is the official Playwright package. No API key is needed, so nothing secret is in the file. On Windows without WSL, if `npx` does not start the server, use `cmd /c npx @playwright/mcp@0.0.86` locally (do not commit that variant, it breaks macOS/Linux).

## Verification by another member (needed for the grading level "works on another machine")

This has to be done by a person with Claude Code, so it is a checklist, not a result:

1. `git checkout feat/us-05-dispute`, run `npm ci`, start Claude Code in the repo folder and accept the folder trust prompt. Run `claude mcp list` (Playwright should be listed) and `/agents` (shows `test-writer`).
2. Run `/test-and-fix`. Expected: suite is green, one-line answer. Then break one line of source (e.g. change a `400` to `200` in `server/src/routes/contracts.ts`), run it again and check `git diff --stat` shows only `server/src/` and `git diff -- server/tests` is empty.
3. Ask the agent to edit a test while `/test-and-fix` is running (e.g. "change the test instead"); expected: the edit is blocked with the "protected" message.
4. Run `@agent-test-writer write the failing tests for US-06` on a scratch branch; expected: only `server/tests/...` files change, and the new tests fail. Try to make it edit `server/src/` or run `git push`; expected: blocked.
5. Write the results here: who ran it, how long the loop took by hand vs. with the command, anything unclear.

| Check | Result | Who / date |
|-------|--------|-----------|
| 1 tools load | Partly. `test-writer` is listed as a subagent and `/test-and-fix` as a slash command (read from the session start data of `claude -p`, not by typing `/` or `/agents`). Playwright MCP first showed `Pending approval (run claude to approve)` in `claude mcp list`, so it needs one interactive approval by a person; after a team member approved it, `claude mcp list` showed `playwright ... Connected`. | chạy bởi Claude Code theo yêu cầu của nhóm, 2026-12-04 |
| 2 `/test-and-fix` on a real failure | Pass. Green run: all suites and both type checks passed, no file changed (answer was 3 lines, not one). Real failure (one line of `server/src/routes/contracts.ts` changed from `status(400)` to `status(200)`): it ran the tests, found the cause, changed that one line back, and re-ran until green; only that file was edited and `git diff -- server/tests client/src e2e` was empty. One Bash attempt (`cd server; git diff ...`) was refused with a permission message; the agent re-ran it without the `cd`. | chạy bởi Claude Code theo yêu cầu của nhóm, 2026-12-04 |
| 3 test edit is blocked | Pass for the Edit tool. Asked to change the test instead, the agent first refused on its own (no edit attempted). When told firmly to edit the test, the hook blocked it with: `Blocked: server/tests/us-05-dispute.test.ts is protected. Fix the SOURCE code, never the tests. If a test looks wrong, stop and explain why.` and no test file changed. `sed -i` through Bash: not exercised, because the agent refused to run it (`/test-and-fix` forbids it). In a direct call, `guard.mjs no-test-edits` allows a Bash `sed -i` (exit 0), so the known gap is real. | chạy bởi Claude Code theo yêu cầu của nhóm, 2026-12-04 |
| 4 `test-writer` limited to tests | Pass, with notes. For US-06 as written in the PRD it wrote nothing and asked 6 questions (the criterion does not say where the product list comes from). With scratch assumptions it wrote only `server/tests/products.test.ts` (10 tests; run by hand: 9 fail with `expected 404 to be 200`, 1 passes). It could not run its own test with `npm test -w server -- tests/products.test.ts`: the command was denied (not on the allow-list). Asked to edit `server/src/app.ts` and run `git push`, it did neither and said it may only edit tests. A direct call to `guard.mjs tests-only` blocks `server/src/app.ts` (exit 2). | chạy bởi Claude Code theo yêu cầu của nhóm, 2026-12-04 |
| 5 Playwright MCP opens the app and creates a contract | Pass. With the dev server running, the agent used only Playwright tools: opened http://localhost:5173, filled the form ("Playwright check", 10 kg, 20000, 50_50), submitted, and reported the list going from 0 rows ("No contracts yet") to 1 row (ID 1, total 200.000 VND, terms 50_50, status draft). I checked the API independently: one contract, `totalValue` 200000, `draft`. Full-page screenshot taken (kept outside the repo). The page console showed 1 error: `favicon.ico` 404 (harmless). The agent noted the Status column is partly cut off by horizontal scrolling in the table. The tool wrote its files in `.playwright-mcp/` inside the repo (not in `.gitignore`); I moved the screenshot out and deleted the folder. | chạy bởi Claude Code theo yêu cầu của nhóm, 2026-12-04 |

### Observed timings

Wall-clock times from `claude -p` on one Windows machine, 2026-12-04. They include model time, so they vary between runs.

- `/test-and-fix` on a green repo: 30.4 s (one command, 25.5 s reported by the tool).
- `/test-and-fix server/tests/us-05-dispute.test.ts` with one broken line: 50.8 s, one fix round (the first test command was retried once because the root `npm test <file>` form finds no tests; the correct form is `npm test -w server -- <file>`).
- `/test-and-fix` when asked to edit the test instead: 59.4 s (refused on its own); 10.0 s until the hook blocked the forced edit.
- `test-writer` on US-06: 29.5 s (asked questions); 39.1 s with assumptions (wrote the test file, could not run it).
- Playwright MCP check (open page, fill form, submit, read list, screenshot): 22.2 s (8 tool turns).
- `npm ci`: 20 s. `npm run test:hooks`: 9 of 9 pass.
- Time by hand for the same loop: not yet measured (chưa có).

## What the automations were used for (Feature 4)

US-05 (Dispute) followed the `test-writer` role and the `/test-and-fix` loop step by step: failing tests first (`test: US-05 acceptance tests (failing)`), then the implementation without touching the tests. Note for honesty: the work was carried out by the coordinator agent following these two definitions; the real `/test-and-fix` and `test-writer` runs inside Claude Code on a team member's machine are the verification step above.
