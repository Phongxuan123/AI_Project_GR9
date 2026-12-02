import { afterEach, describe, expect, it, vi } from "vitest";
import { listContracts } from "./contracts";

afterEach(() => vi.unstubAllGlobals());

describe("api client error handling", () => {
  it("turns an API { error } body into the Error message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "Contract not found" }), { status: 404 })),
    );
    await expect(listContracts()).rejects.toThrow("Contract not found");
  });

  it("reports an unreachable server in plain words", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("failed")));
    await expect(listContracts()).rejects.toThrow("Cannot reach the server");
  });
});
