import { z } from "zod";
import type { PaymentTerms } from "./contract";
import { MAX_STORED_VND } from "../lib/money";

// Percent of the total for the FIRST milestone; the last one takes the remainder
// so the amounts always add up to the total value.
const FIRST_PERCENT: Record<PaymentTerms, number | null> = {
  "50_50": 50,
  "30_70": 30,
  "100_delivery": null,
  "100_upfront": null,
};

export function buildMilestoneAmounts(terms: PaymentTerms, totalValue: number): number[] {
  const percent = FIRST_PERCENT[terms];
  if (percent === null) return [totalValue];
  const first = Math.round((totalValue * percent) / 100);
  return [first, totalValue - first];
}

export const depositInputSchema = z.object({
  amount: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z
      .number({
        required_error: "Amount is required",
        invalid_type_error: "Amount must be a number",
      })
      .int("Amount must be a whole number of VND")
      .gt(0, "Amount must be greater than 0")
      .max(MAX_STORED_VND, "Amount is outside the supported VND range"),
  ),
});

export const PARTIES = ["farmer", "enterprise"] as const;
export type Party = (typeof PARTIES)[number];

// US-04: who is confirming. No login in v1, so the party is named in the body.
export const confirmInputSchema = z.object({
  party: z.enum(PARTIES, {
    errorMap: (issue) => ({
      message:
        issue.code === "invalid_type" && issue.received === "undefined"
          ? "Party is required"
          : "Party must be farmer or enterprise",
    }),
  }),
});

export const DISPUTE_REASON_MAX = 500;

// US-05: who opens the dispute and why. The reason is declared first so that an empty
// reason is always reported as "Reason is required", whatever else is wrong.
export const disputeInputSchema = z.object({
  reason: z
    .string({ required_error: "Reason is required", invalid_type_error: "Reason is required" })
    .trim()
    .min(1, "Reason is required")
    .max(DISPUTE_REASON_MAX, `Reason must be at most ${DISPUTE_REASON_MAX} characters`),
  party: confirmInputSchema.shape.party,
});
