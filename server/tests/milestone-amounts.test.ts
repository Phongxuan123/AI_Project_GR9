import { describe, it, expect } from "vitest";
import { buildMilestoneAmounts } from "../src/schemas/milestones";

describe("buildMilestoneAmounts (unit)", () => {
  it("splits 50_50 evenly", () => {
    expect(buildMilestoneAmounts("50_50", 30_000_000)).toEqual([15_000_000, 15_000_000]);
  });

  it("gives the last milestone the remainder when the split is not exact", () => {
    expect(buildMilestoneAmounts("50_50", 101)).toEqual([51, 50]);
    expect(buildMilestoneAmounts("30_70", 99_999)).toEqual([30_000, 69_999]);
  });

  it("uses a single milestone for the 100% terms", () => {
    expect(buildMilestoneAmounts("100_delivery", 123_457)).toEqual([123_457]);
    expect(buildMilestoneAmounts("100_upfront", 1)).toEqual([1]);
  });

  it("always adds up to the total value", () => {
    for (const total of [1, 2, 3, 7, 99, 1001, 99_999, 30_000_000]) {
      for (const terms of ["50_50", "30_70", "100_delivery", "100_upfront"] as const) {
        const sum = buildMilestoneAmounts(terms, total).reduce((a, b) => a + b, 0);
        expect(sum).toBe(total);
      }
    }
  });
});
