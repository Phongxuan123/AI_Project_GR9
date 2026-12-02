import request from "supertest";
import { describe, it, expect } from "vitest";
import { app } from "../src/app";

describe("app wiring", () => {
  it("returns a JSON 404 for an unknown /api route", async () => {
    const res = await request(app).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Not found" });
  });

  it("answers GET /api/contracts with an empty list on a fresh database", async () => {
    const res = await request(app).get("/api/contracts");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});
