import request from "supertest";
import { expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { prisma } from "../src/lib/prisma";
import { makeLogger, requestId } from "../src/logger";

function capture() {
  const lines: string[] = [];
  const app = createApp({ write: line => { lines.push(line); } });
  return { app, lines };
}

const degraded = { status: "degraded", db: "unreachable" };
const uuid = /^[a-f0-9-]{36}$/;

it("queries PostgreSQL and logs one sanitized JSON line with the caller ID", async () => {
  const { app, lines } = capture();
  const response = await request(app).get("/health?token=private-query")
    .set("Authorization", "Bearer private-key").set("Cookie", "private-cookie")
    .set("x-request-id", "probe.A_1-2").expect(200, { status: "ok", db: "ok" });
  expect(response.headers["x-request-id"]).toBe("probe.A_1-2");
  expect(response.headers["x-frame-options"]).toBe("DENY");
  expect(lines).toHaveLength(1);
  expect(lines[0]).not.toContain("private-");
  expect(JSON.parse(lines[0])).toMatchObject({
    level: 30, reqId: "probe.A_1-2", req: { method: "GET", url: "/health" },
    res: { statusCode: 200 }, responseTime: expect.any(Number),
  });
});

it("replaces unsafe IDs and assigns an ID even on 404", async () => {
  expect(requestId("line\nbreak")).toMatch(uuid);
  const { app } = capture();
  for (const id of ["x".repeat(65), "bad id", ""]) {
    const response = await request(app).get("/api/unknown").set("x-request-id", id).expect(404);
    expect(response.headers["x-request-id"]).toMatch(uuid);
  }
});

it("logs the failed probe with its stack and returns only the degraded status", async () => {
  const { app, lines } = capture();
  const query = vi.spyOn(prisma, "$queryRaw").mockRejectedValueOnce(new Error("offline"));
  try {
    const response = await request(app).get("/health").expect(503, degraded);
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toMatchObject({
      reqId: response.headers["x-request-id"], level: 50, err: { stack: expect.stringContaining("offline") },
    });
  } finally {
    query.mockRestore();
  }
});

it("bounds a hanging probe to three seconds", async () => {
  const { app } = capture();
  const query = vi.spyOn(prisma, "$queryRaw").mockImplementationOnce(() => new Promise<never>(() => {}));
  try {
    const start = Date.now();
    await request(app).get("/health").timeout(4000).expect(503, degraded);
    expect(Date.now() - start).toBeGreaterThanOrEqual(2900);
  } finally {
    query.mockRestore();
  }
});

const origin = "http://localhost:5173";
it("allows only the configured browser origin", async () => {
  const { app } = capture();
  await request(app).get("/health").set("Origin", origin).expect("Access-Control-Allow-Origin", origin);
  const other = await request(app).get("/health").set("Origin", "https://other.example.test");
  expect(other.headers["access-control-allow-origin"]).toBeUndefined();
});

it("answers allowed JSON preflight requests", async () => {
  const { app } = capture();
  const response = await request(app).options("/api/contracts").set("Origin", origin)
    .set("Access-Control-Request-Method", "PUT").set("Access-Control-Request-Headers", "Content-Type")
    .expect(204).expect("Access-Control-Allow-Origin", origin);
  expect(response.headers["access-control-allow-methods"].split(",")).toEqual(
    expect.arrayContaining(["PUT", "PATCH", "DELETE"]));
  expect(response.headers["access-control-allow-headers"]).toMatch(/content-type/i);
  expect(response.headers["x-request-id"]).toMatch(uuid);
});

it("redacts credentials from structured fields and HTTP headers", () => {
  const lines: string[] = [];
  const log = makeLogger({ write: line => { lines.push(line); } });
  log.info({
    password: "hidden-password", user: { token: "hidden-token" }, DATABASE_URL: "hidden-db",
    req: { headers: { authorization: "hidden-auth", cookie: "hidden-cookie" } },
    res: { headers: { "set-cookie": "hidden-session" } },
  });
  expect(lines).toHaveLength(1);
  expect(lines[0]).not.toContain("hidden-");
});
