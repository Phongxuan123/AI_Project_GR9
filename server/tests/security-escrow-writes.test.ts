import request from "supertest";
import { expect, it, vi } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import { confirmUrl, createSignedContract, releaseUrl } from "./helpers";

it("releases a funded milestone through an interactive transaction and updates the balance once", async () => {
  const contract = await createSignedContract({ paymentTerms: "100_delivery", deposit: 30_000_000 });
  const milestone = contract.milestones[0];
  for (const party of ["farmer", "enterprise"]) {
    await request(app).post(confirmUrl(contract.id, milestone.id)).send({ party }).expect(200);
  }
  const transaction = vi.spyOn(prisma, "$transaction");
  try {
    const response = await request(app).post(releaseUrl(contract.id, milestone.id)).expect(200);
    expect(response.body.releasedAmount).toBe(milestone.amount);
    expect(response.body.milestones[0].released).toBe(true);
    expect(transaction).toHaveBeenCalledWith(expect.any(Function));
  } finally {
    transaction.mockRestore();
  }
});

it("includes the current contract status in ordinary confirmation and dispute writes", async () => {
  const contract = await createSignedContract();
  const milestone = contract.milestones[0];
  const update = vi.spyOn(prisma.milestone, "updateMany");
  try {
    await request(app).post(confirmUrl(contract.id, milestone.id)).send({ party: "farmer" }).expect(200);
    await request(app).post(`/api/contracts/${contract.id}/milestones/${milestone.id}/dispute`)
      .send({ party: "enterprise", reason: "The delivery is incomplete." }).expect(200);
    expect(update).toHaveBeenCalledTimes(2);
    for (const [args] of update.mock.calls) {
      expect(args?.where).toMatchObject({ id: milestone.id, contractId: contract.id, contract: { status: "signed" } });
    }
  } finally {
    update.mockRestore();
  }
});
