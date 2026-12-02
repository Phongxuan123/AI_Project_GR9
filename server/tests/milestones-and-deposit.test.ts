import request from "supertest";
import { describe, it, expect } from "vitest";
import { app } from "../src/app";
import { completeContract, createContract, createSignedContract, setStatus } from "./helpers";

const deposit = (id: number, amount: unknown) => request(app).post(`/api/contracts/${id}/deposit`).send({ amount });

describe("US-03 milestones are generated when a contract is signed", () => {
  it("creates no milestones before the contract is signed", async () => {
    const c = await createContract();
    await setStatus(c.id, "pending");
    expect((await request(app).get(`/api/contracts/${c.id}`)).body.milestones).toEqual([]);
  });

  it.each([
    ["50_50", [15_000_000, 15_000_000]],
    ["30_70", [9_000_000, 21_000_000]],
    ["100_delivery", [30_000_000]],
    ["100_upfront", [30_000_000]],
  ])("AC1/AC2: payment terms %s give milestone amounts %j", async (terms, amounts) => {
    const c = await createSignedContract({ paymentTerms: terms });
    expect(c.milestones.map((m) => m.amount)).toEqual(amounts);
    expect(c.milestones.map((m) => m.step)).toEqual(amounts.map((_, i) => i + 1));
  });

  it("the milestone amounts always add up to the total value (30_70 on 99,999 VND)", async () => {
    const c = await createContract({ quantity: 1, pricePerUnit: 99_999, paymentTerms: "30_70" });
    await setStatus(c.id, "pending");
    const signed = await setStatus(c.id, "signed");
    const amounts = signed.body.milestones.map((m: { amount: number }) => m.amount);
    expect(amounts).toEqual([30_000, 69_999]);
    expect(amounts.reduce((a: number, b: number) => a + b, 0)).toBe(99_999);
  });
});

describe("US-03 deposits", () => {
  it("AC3: records a deposit of 10,000,000, then rejects a further 25,000,000 and keeps the amount", async () => {
    const c = await createSignedContract();
    const first = await deposit(c.id, 10_000_000);
    expect(first.status).toBe(200);
    expect(first.body.depositedAmount).toBe(10_000_000);
    const second = await deposit(c.id, 25_000_000);
    expect(second.status).toBe(400);
    expect(second.body.error).toBe("Deposit would exceed the total value (30000000)");
    expect((await request(app).get(`/api/contracts/${c.id}`)).body.depositedAmount).toBe(10_000_000);
  });

  it("allows deposits up to exactly the total value and nothing more", async () => {
    const c = await createSignedContract();
    expect((await deposit(c.id, 30_000_000)).body.depositedAmount).toBe(30_000_000);
    expect((await deposit(c.id, 1)).status).toBe(400);
  });

  it.each(["draft", "pending", "completed", "cancelled"])("AC4: a deposit on a %s contract returns 400", async (state) => {
    const c = await createContract({ paymentTerms: "100_upfront" });
    if (state !== "draft") await setStatus(c.id, "pending");
    if (state === "cancelled") await setStatus(c.id, "cancelled");
    if (state === "completed") await completeContract(c.id);
    const res = await deposit(c.id, 1_000_000);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Deposits are only allowed on a signed contract");
  });

  it.each([
    [0, "Amount must be greater than 0"],
    [-5, "Amount must be greater than 0"],
    [1.5, "Amount must be a whole number of VND"],
    ["abc", "Amount must be a number"],
  ])("rejects the amount %j with '%s'", async (amount, message) => {
    const c = await createSignedContract();
    const res = await deposit(c.id, amount);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(message);
  });

  it("returns 404 for an unknown contract", async () => {
    const res = await deposit(99999, 1);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Contract not found" });
  });

  it("parallel deposits can never push the deposited amount above the total value", async () => {
    const c = await createSignedContract();
    const results = await Promise.all(Array.from({ length: 6 }, () => deposit(c.id, 20_000_000)));
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect((await request(app).get(`/api/contracts/${c.id}`)).body.depositedAmount).toBe(20_000_000);
  });
});
