import request from "supertest";
import { expect, it, vi } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";

it("returns a generic 415 for an unsupported JSON encoding", async () => {
  const response = await request(app).post("/api/contracts")
    .set("Content-Type", "application/json; charset=us-ascii").send("{}");
  expect(response.status).toBe(415);
  expect(response.body).toEqual({ error: "Unsupported request format" });
});

it("keeps internal failures generic in both the response and application log", async () => {
  const query = vi.spyOn(prisma.contract, "findMany").mockRejectedValueOnce(new Error("internal test diagnostic"));
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const response = await request(app).get("/api/contracts").expect(500);
    expect(response.body).toEqual({ error: "Internal server error" });
    expect(log.mock.calls).toEqual([["Unhandled API error"]]);
  } finally {
    log.mockRestore();
    query.mockRestore();
  }
});
