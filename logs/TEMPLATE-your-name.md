# AI Engineering Log – <your name>

## 2026-12-02 – US-02 status flow + US-03 escrow milestones (pair: <driver> + <navigator>)

**Plan from the agent:** 4 steps for US-02 (transition table, PATCH route, client buttons, verification); 6 steps for US-03 (schema+migration, amounts helper, signing, deposit, UI, verification).
**What we changed in the plan:** kept US-02 AC4 out of US-02 (needs milestones) and finished it in US-03; no state-machine library, no new endpoint style; no deposit-history table.
**What the agent got wrong:**
- A server log file (`.srv.log`) was committed by `git add -A`; removed and added to `.gitignore`.
- `prisma migrate dev` failed at `generate` with EPERM because the dev server was running.
- <add your own observations from reading the diff>
**Prompt that worked well:** "Implement only step N. Stop after it and tell me how to verify."
**What I learned:** <fill in>
**Rule added to CLAUDE.md:** see the new "Lessons from Lab 03" rules.
