import request from "supertest";
import { expect, it, vi } from "vitest";
import { app, createApp } from "../src/app";
import { prisma } from "../src/lib/prisma";

it("returns a generic 415 for an unsupported JSON encoding", async () => {
  const response = await request(app).post("/api/contracts")
    .set("Content-Type", "application/json; charset=us-ascii").send("{}");
  expect(response.status).toBe(415);
  expect(response.body).toEqual({ error: "Unsupported request format" });
});

it("correlates a generic 500 with a single server-side stack", async () => {
  const lines: string[] = [];
  const target = createApp({ write: line => { lines.push(line); } });
  const query = vi.spyOn(prisma.contract, "findMany")
    .mockRejectedValueOnce(new Error("diagnostic /private/path postgresql://fake:secret@localhost/app"));
  try {
    const response = await request(target).get("/api/contracts").expect(500);
    const requestId = response.headers["x-request-id"];
    expect(requestId).toMatch(/^[a-f0-9-]{36}$/);
    expect(response.body).toStrictEqual({ error: "Internal error", requestId });
    expect(response.text).not.toMatch(/stack|private|postgres|secret|diagnostic/i);
    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain("secret");
    expect(JSON.parse(lines[0])).toMatchObject({
      level: 50, reqId: requestId, res: { statusCode: 500 },
      err: { stack: expect.stringMatching(/diagnostic[\s\S]*\n\s+at /) },
    });
  } finally {
    query.mockRestore();
  }
});
