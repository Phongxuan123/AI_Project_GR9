import { afterEach, describe, expect, it, vi } from "vitest";
import { disputeMilestone } from "./contracts";

afterEach(() => vi.unstubAllGlobals());

describe("disputeMilestone api call", () => {
  it("POSTs the party and reason as JSON to the milestone's dispute URL and returns the contract", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 7, milestones: [] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await disputeMilestone(7, 3, "enterprise", "Wrong quantity delivered");
    expect(result).toEqual({ id: 7, milestones: [] });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/contracts/7/milestones/3/dispute");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ party: "enterprise", reason: "Wrong quantity delivered" });
  });

  it("turns the API error into the Error message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "Reason is required" }), { status: 400 })),
    );
    await expect(disputeMilestone(7, 3, "farmer", "")).rejects.toThrow("Reason is required");
  });
});
