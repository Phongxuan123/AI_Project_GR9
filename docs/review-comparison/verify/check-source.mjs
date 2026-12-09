import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const pr8 = "589d5edb43b25c9939023cde8739c3052b937328";
const pr10 = "51e974a9a23d685f2189a5be281019b37146daca";
const route = "server/src/routes/contracts.ts";
const page = "client/src/pages/contracts-page.tsx";

function source(ref, file) {
  return execFileSync("git", ["show", `${ref}:${file}`], { encoding: "utf8" });
}

function section(text, start, end) {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from + start.length);
  assert(from >= 0 && to > from, "source section not found");
  return text.slice(from, to);
}

const oldPage = source(pr8, page);
const oldRoute = source(pr8, route);
const currentRoute = readFileSync(route, "utf8");
const oldDispute = source(pr10, page);

assert.match(section(oldPage, "const load =", "useEffect("), /catch[\s\S]*setListError/);
assert.match(section(oldPage, "async function onMilestoneAction", "function renderInput"), /await load\(\);\s*setListError\(errorMessage\)/);
assert.match(oldPage, /aria-label=\{\x60Confirm milestone[^\r\n]+/);
assert.match(oldPage, /Confirm as \{party\}/);
assert.match(oldDispute, /await onMilestoneAction\(\(\) => disputeMilestone[\s\S]{0,120}setDispute\(null\)/);
console.log("X1, X2, X5/C1: historical UI checks matched.");

const oldConfirm = section(oldRoute, 'contractsRouter.post("/:id/milestones/:milestoneId/confirm"', "let releaseQueue");
assert.match(oldConfirm, /where: \{ id: found.milestoneId \}/);
assert.match(currentRoute, /where: \{ id: found.milestoneId, contractId: found.contractId, contract: \{ status: "signed" \} \}/);
assert.match(oldRoute, /findUnique\(\{ where: \{ id \}, include: withMilestones \}\);\s*res.json\(toResponse\(full as ContractWithMilestones\)\)/);
assert.match(currentRoute, /toResponse\(full as ContractWithMilestones\)/);
const deposit = section(oldRoute, 'contractsRouter.post("/:id/deposit"', "async function findMilestone");
assert.match(deposit, /status: "signed", depositedAmount:/);
assert.equal(deposit.match(/Deposit would exceed the total value/g)?.length, 2);
console.log("C3, X4/C4, C5: historical write conditions, nullable cast and message branches matched.");

assert.match(source(pr10, "server/src/app.ts"), /app.use\(express.json\(\)\)/);
assert.match(readFileSync("server/src/app.ts", "utf8"), /express.json\(\{ limit: "100kb" \}\)/);
assert.match(source(pr10, "server/src/schemas/milestones.ts"), /\.max\(DISPUTE_REASON_MAX/);
assert.match(oldDispute, /maxLength=\{500\}/);
assert(500 * 6 < 100 * 1024);
assert.match(source(pr10, "client/src/pages/dispute.test.tsx"), /shows the server's message when the dispute is rejected/);
assert.match(source(pr10, "docs/PRD.md"), /How does a dispute end, and who decides\?/);
assert.match(source(pr10, "server/src/schemas/milestones.ts"), /No login in v1, so the party is named in the body/);
console.log("C6, C7, C9, C10: request cap, existing error test, dispute scope and identity policy checked.");

assert.match(currentRoute, /confirmedByFarmer: true, confirmedByEnterprise: true, contract: \{ status: "signed" \}/);
assert.match(currentRoute, /id: milestoneId, contractId, released: false, disputed: false/);
assert.match(currentRoute, /await prisma.\$transaction\(async \(tx\)/);
console.log("X7/C2: current transactional safeguards inspected. No empirical race result.");
