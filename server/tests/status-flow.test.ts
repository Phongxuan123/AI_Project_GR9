import request from "supertest";
import { describe, it, expect } from "vitest";
import { app } from "../src/app";
import { createContract, createSignedContract, setStatus } from "./helpers";

describe("US-02 status flow", () => {
  it("AC1: draft -> pending -> signed works step by step", async () => {
    const c = await createContract();
    const pending = await setStatus(c.id, "pending");
    expect(pending.status).toBe(200);
    expect(pending.body.status).toBe("pending");
    const signed = await setStatus(c.id, "signed");
    expect(signed.status).toBe(200);
    expect(signed.body.status).toBe("signed");
  });

  it("AC2: draft -> signed (skipping pending) is rejected and the status stays draft", async () => {
    const c = await createContract();
    const res = await setStatus(c.id, "signed");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Cannot change status from draft to signed");
    expect((await request(app).get(`/api/contracts/${c.id}`)).body.status).toBe("draft");
  });

  it.each([
    ["pending", "draft"],
    ["pending", "pending"],
    ["signed", "pending"],
  ])("rejects %s -> %s", async (from, to) => {
    const c = await createContract();
    await setStatus(c.id, "pending");
    if (from === "signed") await setStatus(c.id, "signed");
    const res = await setStatus(c.id, to);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(`Cannot change status from ${from} to ${to}`);
  });

  it.each(["draft", "pending", "signed"])("AC3: a contract can be cancelled from %s and is then final", async (from) => {
    const c = await createContract();
    if (from !== "draft") await setStatus(c.id, "pending");
    if (from === "signed") await setStatus(c.id, "signed");
    expect((await setStatus(c.id, "cancelled")).status).toBe(200);
    const again = await setStatus(c.id, "pending");
    expect(again.status).toBe(400);
    expect(again.body.error).toBe("Cannot change status from cancelled to pending");
  });

  it("rejects an unknown status value and a missing status", async () => {
    const c = await createContract();
    const unknown = await setStatus(c.id, "archived");
    expect(unknown.status).toBe(400);
    expect(unknown.body.error).toBe("Status must be one of: draft, pending, signed, completed, cancelled");
    const missing = await request(app).patch(`/api/contracts/${c.id}/status`).send({});
    expect(missing.status).toBe(400);
    expect(missing.body.error).toBe("Status is required");
  });

  it("returns 404 when the contract does not exist", async () => {
    const res = await setStatus(99999, "pending");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Contract not found" });
  });

  it("AC4: a signed contract cannot be completed while a milestone is unreleased", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    const res = await setStatus(c.id, "completed");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Cannot complete: every milestone must be released first");
    expect((await request(app).get(`/api/contracts/${c.id}`)).body.status).toBe("signed");
  });
});
