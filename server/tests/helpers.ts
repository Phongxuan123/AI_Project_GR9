import request from "supertest";
import { app } from "../src/app";

export const validContract = {
  productName: "Cà phê Robusta",
  quantity: 500,
  unit: "kg",
  pricePerUnit: 60000, // total value 30,000,000
  deliveryDate: "2026-12-30",
  farmerName: "Nguyễn Văn A",
  enterpriseName: "Công ty B",
  paymentTerms: "50_50",
};

export async function createContract(overrides: Record<string, unknown> = {}) {
  const res = await request(app).post("/api/contracts").send({ ...validContract, ...overrides });
  if (res.status !== 201) throw new Error(`createContract failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body as { id: number; totalValue: number; milestones: unknown[] };
}

export async function setStatus(id: number, status: string) {
  return request(app).patch(`/api/contracts/${id}/status`).send({ status });
}

/** A signed contract (milestones generated), optionally with money deposited into escrow. */
export async function createSignedContract(opts: { paymentTerms?: string; deposit?: number } = {}) {
  const c = await createContract(opts.paymentTerms ? { paymentTerms: opts.paymentTerms } : {});
  await setStatus(c.id, "pending");
  const signed = await setStatus(c.id, "signed");
  if (signed.status !== 200) throw new Error(`signing failed: ${signed.status} ${JSON.stringify(signed.body)}`);
  if (opts.deposit) {
    const dep = await request(app).post(`/api/contracts/${c.id}/deposit`).send({ amount: opts.deposit });
    if (dep.status !== 200) throw new Error(`deposit failed: ${dep.status} ${JSON.stringify(dep.body)}`);
  }
  const got = await request(app).get(`/api/contracts/${c.id}`);
  return got.body as {
    id: number;
    totalValue: number;
    depositedAmount: number;
    releasedAmount: number;
    milestones: { id: number; step: number; amount: number; confirmedByFarmer: boolean; confirmedByEnterprise: boolean; released: boolean; disputed: boolean }[];
  };
}

export const confirmUrl = (contractId: number, milestoneId: number) =>
  `/api/contracts/${contractId}/milestones/${milestoneId}/confirm`;
export const releaseUrl = (contractId: number, milestoneId: number) =>
  `/api/contracts/${contractId}/milestones/${milestoneId}/release`;

/** Takes a draft contract with ONE milestone all the way to `completed` (deposit, confirm both sides, release). */
export async function completeContract(id: number) {
  await setStatus(id, "pending");
  await setStatus(id, "signed");
  const c = (await request(app).get(`/api/contracts/${id}`)).body;
  await request(app).post(`/api/contracts/${id}/deposit`).send({ amount: c.totalValue }).expect(200);
  const mid = c.milestones[0].id;
  await request(app).post(confirmUrl(id, mid)).send({ party: "farmer" }).expect(200);
  await request(app).post(confirmUrl(id, mid)).send({ party: "enterprise" }).expect(200);
  await request(app).post(releaseUrl(id, mid)).expect(200);
  await setStatus(id, "completed");
}
