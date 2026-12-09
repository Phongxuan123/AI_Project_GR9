import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const workflow = readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8");

it("pins all remote actions to full commit SHAs", () => {
  const actions = Array.from(workflow.matchAll(/^\s*(?:-\s*)?uses:\s*(\S+)/gm), ([, ref]) => ref);
  expect(actions.some((ref) => ref.startsWith("actions/checkout@"))).toBe(true);
  expect(actions.some((ref) => ref.startsWith("actions/setup-node@"))).toBe(true);
  for (const action of actions.filter((ref) => !ref.startsWith("./"))) {
    expect(action).toMatch(/^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/);
  }
});
