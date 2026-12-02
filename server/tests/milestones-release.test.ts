import request from "supertest";
import { describe, it, expect } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import { confirmUrl, createSignedContract, releaseUrl } from "./helpers";

async function confirmBoth(contractId: number, milestoneId: number) {
  await request(app).post(confirmUrl(contractId, milestoneId)).send({ party: "farmer" }).expect(200);
  await request(app).post(confirmUrl(contractId, milestoneId)).send({ party: "enterprise" }).expect(200);
}

async function contractOf(id: number) {
  return (await request(app).get(`/api/contracts/${id}`)).body;
}

describe("US-04 confirm a milestone", () => {
  it("AC4: rejects a party that is neither farmer nor enterprise with 400", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    const res = await request(app).post(confirmUrl(c.id, c.milestones[0].id)).send({ party: "bank" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/party/i);
    const m = (await contractOf(c.id)).milestones[0];
    expect(m.confirmedByFarmer).toBe(false);
    expect(m.confirmedByEnterprise).toBe(false);
  });

  it("AC4: rejects a missing party with 400", async () => {
    const c = await createSignedContract();
    const res = await request(app).post(confirmUrl(c.id, c.milestones[0].id)).send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/party/i);
  });

  it("the farmer confirming sets only the farmer flag", async () => {
    const c = await createSignedContract();
    const res = await request(app).post(confirmUrl(c.id, c.milestones[0].id)).send({ party: "farmer" });
    expect(res.status).toBe(200);
    const m = res.body.milestones[0];
    expect(m.confirmedByFarmer).toBe(true);
    expect(m.confirmedByEnterprise).toBe(false);
    expect(res.body.milestones[1].confirmedByFarmer).toBe(false);
  });

  it("the enterprise confirming sets only the enterprise flag", async () => {
    const c = await createSignedContract();
    const res = await request(app).post(confirmUrl(c.id, c.milestones[1].id)).send({ party: "enterprise" });
    expect(res.status).toBe(200);
    expect(res.body.milestones[1].confirmedByEnterprise).toBe(true);
    expect(res.body.milestones[1].confirmedByFarmer).toBe(false);
  });

  it("confirming twice is harmless and keeps the flag true", async () => {
    const c = await createSignedContract();
    await request(app).post(confirmUrl(c.id, c.milestones[0].id)).send({ party: "farmer" }).expect(200);
    const again = await request(app).post(confirmUrl(c.id, c.milestones[0].id)).send({ party: "farmer" });
    expect(again.status).toBe(200);
    expect(again.body.milestones[0].confirmedByFarmer).toBe(true);
  });

  it("a milestone cannot be confirmed once the contract is cancelled", async () => {
    const c = await createSignedContract();
    await request(app).patch(`/api/contracts/${c.id}/status`).send({ status: "cancelled" }).expect(200);
    const res = await request(app).post(confirmUrl(c.id, c.milestones[0].id)).send({ party: "farmer" });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Milestones can only be confirmed on a signed contract");
    expect((await contractOf(c.id)).milestones[0].confirmedByFarmer).toBe(false);
  });

  it("returns 404 for an unknown contract, an unknown milestone, or a milestone of another contract", async () => {
    const a = await createSignedContract();
    const b = await createSignedContract();
    const body = { party: "farmer" };
    const noContract = await request(app).post(confirmUrl(99999, a.milestones[0].id)).send(body);
    expect(noContract.status).toBe(404);
    expect(noContract.body.error).toMatch(/contract not found/i);
    expect((await request(app).post(confirmUrl(a.id, 99999)).send(body)).status).toBe(404);
    const wrong = await request(app).post(confirmUrl(a.id, b.milestones[0].id)).send(body);
    expect(wrong.status).toBe(404);
    expect(wrong.body.error).toMatch(/milestone not found/i);
  });
});

describe("US-04 release a milestone", () => {
  it("AC1: a milestone confirmed only by the farmer cannot be released (400) and stays unreleased", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    const mid = c.milestones[0].id;
    await request(app).post(confirmUrl(c.id, mid)).send({ party: "farmer" }).expect(200);

    const res = await request(app).post(releaseUrl(c.id, mid));
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/both/i);

    const after = await contractOf(c.id);
    expect(after.milestones[0].released).toBe(false);
    expect(after.releasedAmount).toBe(0);
  });

  it("AC1: an unconfirmed milestone cannot be released either", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    const res = await request(app).post(releaseUrl(c.id, c.milestones[0].id));
    expect(res.status).toBe(400);
    expect((await contractOf(c.id)).releasedAmount).toBe(0);
  });

  it("AC2: releases a fully confirmed milestone and raises the released amount by exactly its amount", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    const [m1, m2] = c.milestones;
    await confirmBoth(c.id, m1.id);

    const res = await request(app).post(releaseUrl(c.id, m1.id));
    expect(res.status).toBe(200);
    expect(res.body.releasedAmount).toBe(15_000_000);
    expect(res.body.milestones.find((m: { id: number }) => m.id === m1.id).released).toBe(true);
    expect(res.body.milestones.find((m: { id: number }) => m.id === m2.id).released).toBe(false);
  });

  it("AC2: the release is stored, not only returned", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    await confirmBoth(c.id, c.milestones[0].id);
    await request(app).post(releaseUrl(c.id, c.milestones[0].id)).expect(200);
    const after = await contractOf(c.id);
    expect(after.releasedAmount).toBe(15_000_000);
    expect(after.milestones[0].released).toBe(true);
  });

  it("AC2: releasing when deposited minus released equals the milestone amount is allowed (boundary)", async () => {
    const c = await createSignedContract({ deposit: 15_000_000 });
    await confirmBoth(c.id, c.milestones[0].id);
    const res = await request(app).post(releaseUrl(c.id, c.milestones[0].id));
    expect(res.status).toBe(200);
    expect(res.body.releasedAmount).toBe(15_000_000);
  });

  it("AC3: both confirmed but deposit is too small returns 400 and releases nothing", async () => {
    const c = await createSignedContract({ deposit: 10_000_000 });
    await confirmBoth(c.id, c.milestones[0].id);
    const res = await request(app).post(releaseUrl(c.id, c.milestones[0].id));
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/deposit/i);
    const after = await contractOf(c.id);
    expect(after.releasedAmount).toBe(0);
    expect(after.milestones[0].released).toBe(false);
  });

  it("AC3: money already released is not available again for the next milestone", async () => {
    const c = await createSignedContract({ deposit: 20_000_000 });
    const [m1, m2] = c.milestones;
    await confirmBoth(c.id, m1.id);
    await confirmBoth(c.id, m2.id);
    await request(app).post(releaseUrl(c.id, m1.id)).expect(200);

    const second = await request(app).post(releaseUrl(c.id, m2.id)); // 20M deposited - 15M released = 5M < 15M
    expect(second.status).toBe(400);
    const after = await contractOf(c.id);
    expect(after.releasedAmount).toBe(15_000_000);
    expect(after.milestones[1].released).toBe(false);
  });

  it("a released milestone cannot be released a second time", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    await confirmBoth(c.id, c.milestones[0].id);
    await request(app).post(releaseUrl(c.id, c.milestones[0].id)).expect(200);
    const again = await request(app).post(releaseUrl(c.id, c.milestones[0].id));
    expect(again.status).toBe(400);
    expect(again.body.error).toMatch(/already released/i);
    expect((await contractOf(c.id)).releasedAmount).toBe(15_000_000);
  });

  it("AC2 (not disputed): a disputed milestone confirmed by both sides is not released", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    await confirmBoth(c.id, c.milestones[0].id);
    await prisma.milestone.update({ where: { id: c.milestones[0].id }, data: { disputed: true } });
    const res = await request(app).post(releaseUrl(c.id, c.milestones[0].id));
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/disput/i);
    expect((await contractOf(c.id)).releasedAmount).toBe(0);
  });

  it("concurrent release requests for the same milestone release it exactly once", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    await confirmBoth(c.id, c.milestones[0].id);
    const results = await Promise.all(
      Array.from({ length: 5 }, () => request(app).post(releaseUrl(c.id, c.milestones[0].id))),
    );
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(results.filter((r) => r.status === 400)).toHaveLength(4);
    expect((await contractOf(c.id)).releasedAmount).toBe(15_000_000);
  });

  it("returns 404 for an unknown contract or milestone", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    const noContract = await request(app).post(releaseUrl(99999, c.milestones[0].id));
    expect(noContract.status).toBe(404);
    expect(noContract.body.error).toMatch(/contract not found/i);
    const noMilestone = await request(app).post(releaseUrl(c.id, 99999));
    expect(noMilestone.status).toBe(404);
    expect(noMilestone.body.error).toMatch(/milestone not found/i);
  });

  it("a cancelled contract's milestones cannot be released", async () => {
    const c = await createSignedContract({ deposit: 30_000_000 });
    await confirmBoth(c.id, c.milestones[0].id);
    await request(app).patch(`/api/contracts/${c.id}/status`).send({ status: "cancelled" }).expect(200);
    const res = await request(app).post(releaseUrl(c.id, c.milestones[0].id));
    expect(res.status).toBe(400);
    expect((await contractOf(c.id)).releasedAmount).toBe(0);
  });
});
