import { expect, it } from "vitest";
import { contractInputSchema } from "../src/schemas/contract";
import { depositInputSchema, disputeInputSchema } from "../src/schemas/milestones";

const contract = {
  productName: "Cà phê", quantity: 1, unit: "kg", pricePerUnit: 500,
  deliveryDate: "2027-01-10", farmerName: "Nguyễn An", enterpriseName: "HTX Cà phê",
  paymentTerms: "100_delivery",
};
const maxVnd = 2_147_483_647;

it.each([
  ["product label", { productName: "a".repeat(201) }],
  ["unit", { unit: "a".repeat(33) }],
  ["farmer label", { farmerName: "a".repeat(201) }],
  ["enterprise label", { enterpriseName: "a".repeat(201) }],
  ["quantity", { quantity: 1_000_001 }],
  ["unit price", { pricePerUnit: maxVnd + 1 }],
  ["combined value", { quantity: 2, pricePerUnit: maxVnd }],
  ["value rounded to zero", { quantity: 0.1, pricePerUnit: 1 }],
] as const)("rejects a contract outside the %s boundary", (_name, changed) => {
  expect(contractInputSchema.safeParse({ ...contract, ...changed }).success).toBe(false);
});

it("accepts the maximum stored total and ordinary fractional quantities", () => {
  expect(contractInputSchema.safeParse({ ...contract, pricePerUnit: maxVnd }).success).toBe(true);
  expect(contractInputSchema.safeParse({ ...contract, quantity: 2.5 }).success).toBe(true);
});

it("bounds deposit values to the storage range", () => {
  expect(depositInputSchema.safeParse({ amount: maxVnd }).success).toBe(true);
  expect(depositInputSchema.safeParse({ amount: maxVnd + 1 }).success).toBe(false);
});

it("keeps the existing dispute reason limit", () => {
  expect(disputeInputSchema.safeParse({ reason: "a".repeat(500), party: "farmer" }).success).toBe(true);
  expect(disputeInputSchema.safeParse({ reason: "a".repeat(501), party: "farmer" }).success).toBe(false);
});
