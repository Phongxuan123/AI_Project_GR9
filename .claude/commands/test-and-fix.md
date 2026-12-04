---
description: Run the tests and the type check, fix failures in SOURCE code only (never in tests), repeat up to 3 times
argument-hint: [optional server/client test file or pattern]
allowed-tools: Bash(npm test *) Bash(npm run test:e2e *) Bash(npx tsc *) Read Grep Glob Edit
hooks:
  PreToolUse:
    - matcher: "Edit|Write|MultiEdit"
      hooks:
        - type: command
          command: "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/guard.mjs\" no-test-edits"
    - matcher: "Bash"
      hooks:
        - type: command
          command: "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/guard.mjs\" safe-bash"
---
Goal: make the suite green by fixing the source code. Read `CLAUDE.md` first (conventions, test rules).

1. Arguments: `$ARGUMENTS`. If the word `e2e` is in them, also run the E2E suite and remove that word before passing the rest on.
   Run the tests: with no arguments `npm test`; for a file or pattern use the workspace form from `CLAUDE.md`, with the path relative to the workspace: `server/tests/x.test.ts` -> `npm test -w server -- tests/x.test.ts`, `client/src/pages/x.test.tsx` -> `npm test -w client -- src/pages/x.test.tsx` (plain `npm test <file>` at the root finds no tests).
   Then run `npx tsc --noEmit -p server` and `npx tsc --noEmit -p client`.
   Run `npm run test:e2e` only if `e2e` was asked for or the change touches `client/` pages.
2. If everything passes, reply with one line and stop.
3. If something fails, list each failure in one line (test name or file:line -> reason) and decide first:
   - **Source bug** -> fix it in `server/src/` or `client/src/` (smallest change, no refactor).
   - **The test looks wrong or contradicts `docs/PRD.md`** -> STOP. Do not edit it. Explain which acceptance criterion it breaks and wait for the user.
4. Do not special-case test data (`if (title === "...")`) and do not hard-code expected values.
5. Run the same commands again. Repeat at most 3 rounds. If still red after round 3, stop and report what is left.

A hook blocks edits to `server/tests/`, `e2e/`, `client/src/**/*.test.*`, `client/src/test/`, `.env*`, `*.db`, `.github/workflows/` and `playwright.config.ts`. If an edit is blocked, do not look for another way around it (no `sed -i`, no shell redirects): report it. A second hook allows only `npm test`, `npm run test:e2e`, `npx tsc --noEmit -p server|client` and read-only `git status|diff|log|show` in Bash, with no shell operators, so use those forms exactly (no `cd x; ...`).

Finish with: a table of failures and fixes, the files you changed, and anything you could not fix. Do not commit.
