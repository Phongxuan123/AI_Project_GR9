import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

it.each([
  ["", "/api/contracts"],
  ["https://api.example.test/", "https://api.example.test/api/contracts"],
])("requests contracts using the configured API base (case %#)", async (base, expected) => {
  vi.stubEnv("VITE_API_URL", base);
  const fetchMock = vi.fn().mockResolvedValue(Response.json([]));
  vi.stubGlobal("fetch", fetchMock);
  const { listContracts } = await import("./contracts");
  await listContracts();
  expect(fetchMock.mock.calls[0][0]).toBe(expected);
});
