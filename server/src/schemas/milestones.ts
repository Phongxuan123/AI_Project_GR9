import { z } from "zod";
import type { PaymentTerms } from "./contract";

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
      .gt(0, "Amount must be greater than 0"),
  ),
});
