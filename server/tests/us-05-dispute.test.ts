import request from "supertest";
import { describe, it, expect } from "vitest";
import { app } from "../src/app";
import { confirmUrl, createContract, createSignedContract, releaseUrl, setStatus } from "./helpers";

const disputeUrl = (contractId: number, milestoneId: number) =>
  `/api/contracts/${contractId}/milestones/${milestoneId}/dispute`;

async function contractOf(id: number) {
  return (await request(app).get(`/api/contracts/${id}`)).body;
}

describe("US-05 open a dispute on a milestone", () => {
  it("AC1: either side can open a dispute; the milestone shows as disputed and the reason is stored", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    const res = await request(app)
      .post(disputeUrl(c.id, c.milestones[0].id))
      .send({ party: "farmer", reason: "Wrong quantity delivered" });
    expect(res.status).toBe(200);
    const m = res.body.milestones[0];
    expect(m.disputed).toBe(true);
    expect(m.disputeReason).toBe("Wrong quantity delivered");
    expect(m.disputedBy).toBe("farmer");
    // the other milestone is not affected
    expect(res.body.milestones[1].disputed).toBe(false);
    expect(res.body.milestones[1].disputeReason).toBeNull();
    // it is really stored, not only echoed
    const stored = (await contractOf(c.id)).milestones[0];
    expect(stored.disputed).toBe(true);
    expect(stored.disputeReason).toBe("Wrong quantity delivered");
  });

  it("AC1: the enterprise can open a dispute too", async () => {
    const c = await createSignedContract();
    const res = await request(app)
      .post(disputeUrl(c.id, c.milestones[1].id))
      .send({ party: "enterprise", reason: "Goods arrived damaged" });
    expect(res.status).toBe(200);
    expect(res.body.milestones[1].disputed).toBe(true);
    expect(res.body.milestones[1].disputedBy).toBe("enterprise");
    expect(res.body.milestones[0].disputed).toBe(false);
  });

  it("the reason is trimmed before it is stored", async () => {
    const c = await createSignedContract();
    const res = await request(app)
      .post(disputeUrl(c.id, c.milestones[0].id))
      .send({ party: "farmer", reason: "   Late payment   " });
    expect(res.status).toBe(200);
    expect(res.body.milestones[0].disputeReason).toBe("Late payment");
  });

  it.each([
    ["an empty reason", { party: "farmer", reason: "" }],
    ["a reason of only spaces", { party: "farmer", reason: "    " }],
    ["a missing reason", { party: "farmer" }],
    ["a reason that is not text", { party: "farmer", reason: 42 }],
  ])("AC2: %s gives 400 'Reason is required' and nothing changes", async (_name, body) => {
    const c = await createSignedContract();
    const res = await request(app).post(disputeUrl(c.id, c.milestones[0].id)).send(body);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Reason is required" });
    const m = (await contractOf(c.id)).milestones[0];
    expect(m.disputed).toBe(false);
    expect(m.disputeReason).toBeNull();
  });

  it("rejects a reason longer than 500 characters with 400 and stores nothing", async () => {
    const c = await createSignedContract();
    const res = await request(app)
      .post(disputeUrl(c.id, c.milestones[0].id))
      .send({ party: "farmer", reason: "x".repeat(501) });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Reason must be at most 500 characters" });
    expect((await contractOf(c.id)).milestones[0].disputed).toBe(false);
  });

  it("accepts a reason of exactly 500 characters", async () => {
    const c = await createSignedContract();
    const res = await request(app)
      .post(disputeUrl(c.id, c.milestones[0].id))
      .send({ party: "farmer", reason: "x".repeat(500) });
    expect(res.status).toBe(200);
    expect(res.body.milestones[0].disputeReason).toHaveLength(500);
  });

  it.each([
    ["a party that is neither farmer nor enterprise", { party: "bank", reason: "Wrong quantity" }, /party must be farmer or enterprise/i],
    ["a missing party", { reason: "Wrong quantity" }, /party is required/i],
  ])("rejects %s with 400 and stores nothing", async (_name, body, message) => {
    const c = await createSignedContract();
    const res = await request(app).post(disputeUrl(c.id, c.milestones[0].id)).send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(message);
    expect((await contractOf(c.id)).milestones[0].disputed).toBe(false);
  });

  it("AC3: a disputed milestone confirmed by both sides cannot be released and no money moves", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    const mid = c.milestones[0].id;
    await request(app).post(disputeUrl(c.id, mid)).send({ party: "enterprise", reason: "Wrong quantity delivered" }).expect(200);
    await request(app).post(confirmUrl(c.id, mid)).send({ party: "farmer" }).expect(200);
    await request(app).post(confirmUrl(c.id, mid)).send({ party: "enterprise" }).expect(200);

    const res = await request(app).post(releaseUrl(c.id, mid));
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "A disputed milestone cannot be released" });
    const after = await contractOf(c.id);
    expect(after.milestones[0].released).toBe(false);
    expect(after.releasedAmount).toBe(0);
  });

  it("a dispute only blocks its own milestone: the other one can still be released", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    await request(app).post(disputeUrl(c.id, c.milestones[0].id)).send({ party: "farmer", reason: "Wrong quantity delivered" }).expect(200);
    const other = c.milestones[1].id;
    await request(app).post(confirmUrl(c.id, other)).send({ party: "farmer" }).expect(200);
    await request(app).post(confirmUrl(c.id, other)).send({ party: "enterprise" }).expect(200);
    const res = await request(app).post(releaseUrl(c.id, other));
    expect(res.status).toBe(200);
    expect(res.body.releasedAmount).toBe(c.milestones[1].amount);
    expect(res.body.milestones[0].released).toBe(false);
    expect(res.body.milestones[0].disputed).toBe(true);
  });

  it("AC4: a milestone that is already released cannot be disputed and keeps its state", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    const mid = c.milestones[0].id;
    await request(app).post(confirmUrl(c.id, mid)).send({ party: "farmer" }).expect(200);
    await request(app).post(confirmUrl(c.id, mid)).send({ party: "enterprise" }).expect(200);
    await request(app).post(releaseUrl(c.id, mid)).expect(200);

    const res = await request(app).post(disputeUrl(c.id, mid)).send({ party: "farmer", reason: "Changed my mind" });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "A released milestone cannot be disputed" });
    const m = (await contractOf(c.id)).milestones[0];
    expect(m.released).toBe(true);
    expect(m.disputed).toBe(false);
    expect(m.disputeReason).toBeNull();
  });

  it("a milestone that is already disputed cannot be disputed again and keeps the first reason", async () => {
    const c = await createSignedContract();
    const mid = c.milestones[0].id;
    await request(app).post(disputeUrl(c.id, mid)).send({ party: "farmer", reason: "First reason" }).expect(200);
    const res = await request(app).post(disputeUrl(c.id, mid)).send({ party: "enterprise", reason: "Second reason" });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Milestone is already disputed" });
    const m = (await contractOf(c.id)).milestones[0];
    expect(m.disputeReason).toBe("First reason");
    expect(m.disputedBy).toBe("farmer");
  });

  it("a dispute cannot be opened on a cancelled contract", async () => {
    const c = await createSignedContract();
    await setStatus(c.id, "cancelled");
    const res = await request(app).post(disputeUrl(c.id, c.milestones[0].id)).send({ party: "farmer", reason: "Wrong quantity" });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Disputes can only be opened on a signed contract" });
    expect((await contractOf(c.id)).milestones[0].disputed).toBe(false);
  });

  it("returns 404 with a message for an unknown contract", async () => {
    const res = await request(app).post(disputeUrl(999999, 1)).send({ party: "farmer", reason: "Wrong quantity" });
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Contract not found" });
  });

  it("returns 404 with a message for an unknown milestone", async () => {
    const c = await createSignedContract();
    const res = await request(app).post(disputeUrl(c.id, 999999)).send({ party: "farmer", reason: "Wrong quantity" });
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Milestone not found" });
  });

  it("returns 404 for a milestone that belongs to another contract", async () => {
    const a = await createSignedContract();
    const b = await createSignedContract();
    const res = await request(app).post(disputeUrl(a.id, b.milestones[0].id)).send({ party: "farmer", reason: "Wrong quantity" });
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Milestone not found" });
    expect((await contractOf(b.id)).milestones[0].disputed).toBe(false);
  });

  it("a contract that was never signed has no milestones to dispute", async () => {
    const draft = await createContract();
    const res = await request(app).post(disputeUrl(draft.id, 1)).send({ party: "farmer", reason: "Wrong quantity" });
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Milestone not found" });
  });
});
