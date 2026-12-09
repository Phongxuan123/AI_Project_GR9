## What

- Record the five sandbox bug hunts with separate red and fix commits, the portable patch and five regression test files.
- Compare the two separately recorded AI reviews of PRs #8 and #10. Include the adjudication, source assertions, client observations and review checklist.

## Evidence

- Sandbox baseline passed 118 server, 23 client and five E2E tests. The fixed sandbox passed 124 server, 25 client and five E2E tests. Both workspace typechecks passed before and after.
- Codex submitted seven comments, six valid. Claude submitted ten comments, six valid. Two valid findings overlap. The combined set has ten distinct valid findings. Both historical PR heads typechecked in both workspaces.
- Six client verification probes passed. The dispute-error probe recorded the alert, loss of the draft reason and empty form on reopen. The escrow guard comparison uses source evidence; runtime concurrency is unmeasured.

## Scope

The change consists of documentation, sandbox evidence and opt-in verification files. The normal application, tests and CI configuration stay as they are.

## AI usage

Claude coordinated the lab and supplied the second review. Codex completed the blind sandbox investigation and froze its review before reading Claude's observations.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_0161dE8icQYsVPLMwryt4yeY
