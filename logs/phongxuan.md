# AI Engineering Log – Phongxuan

## 2026-12-02 – US-02 Contract status flow + US-03 Escrow milestones (pair: <driver> + <navigator>)

**Plan from the agent:**
- US-02 (4 steps): (1) transition table + zod schema, (2) `PATCH /api/contracts/:id/status`, (3) client buttons, (4) manual check of AC1–AC4.
- US-03 (6 steps): (1) Prisma `Milestone` model + deposit/released fields + migration, (2) pure `buildMilestoneAmounts`, (3) create milestones when a contract becomes `signed`, (4) `POST /:id/deposit`, (5) expose milestones in responses and show them in the UI, (6) manual check of AC1–AC4.

**What we changed in the plan:**
- US-02 AC4 ("completed needs all milestones released") depends on milestones from US-03. We kept it out of the US-02 code, made `completed` return 400 with a clear message for now, and finished it in US-03. The US-03 branch is stacked on US-02 for this reason.
- No state-machine library and no separate "transition" endpoint; a plain lookup table is enough.
- No deposit-history table; a single `depositedAmount` number is enough for v1.
- The last milestone takes the remainder, so amounts always add up to the total.
- No new npm packages.

**What the agent got wrong:**
- `git add -A` committed a server log file (`.srv.log`). We removed it from git and added it to `.gitignore`.
- `prisma migrate dev` failed at the generate step with EPERM because the dev server was still running. Stopping the server and running `prisma generate` fixed it.
- It rebased the branches onto the team's `main` without noticing the rebase had stopped on a conflict (an untracked `.srv.log` blocked it). It pushed anyway, so the branches had no common history with `main`. We deleted those two remote branches (no PRs existed yet), cherry-picked the commits onto `origin/main` and pushed again, without force push.
- <add anything you spotted yourself while reading the diff>

**Prompt that worked well:** "Implement only step N. Stop after it and tell me how to verify."

**What I learned:**
- Reading the plan before coding exposed the US-02 / US-03 dependency early, so we avoided a half-working AC.
- Check `git status` and the rebase/push output, not just that a command ran. A failed step can still let the next one run.
- <add your own lesson>

**Rule added to CLAUDE.md:** "Lessons from Lab 03": one plan step at a time; save the plan in `docs/notes/us-XX.md`; use `git add -A` and check `git status`; never commit logs or `*.db`; stop the dev server before `prisma generate`; empty query parameters mean "no filter".

**Exit ticket candidate:** the line `.srv.log` that the agent's `git add -A` added to a commit. Rejected: it is a runtime log, not source, so it was removed and put in `.gitignore`.
