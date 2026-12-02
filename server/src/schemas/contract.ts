import { z } from "zod";

export const PAYMENT_TERMS = ["50_50", "30_70", "100_delivery", "100_upfront"] as const;
export type PaymentTerms = (typeof PAYMENT_TERMS)[number];

// Empty string or null counts as "missing" so it yields "<Field> is required".
const emptyToUndefined = (v: unknown) =>
  v === "" || v === null || (typeof v === "string" && v.trim() === "") ? undefined : v;

const requiredString = (label: string) =>
  z.preprocess(
    emptyToUndefined,
    z
      .string({
        required_error: `${label} is required`,
        invalid_type_error: `${label} must be text`,
      })
      .trim()
      .min(1, `${label} is required`),
  );

const positiveNumber = (label: string) =>
  z.preprocess(
    emptyToUndefined,
    z
      .number({
        required_error: `${label} is required`,
        invalid_type_error: `${label} must be a number`,
      })
      .finite(`${label} must be a number`)
      .gt(0, `${label} must be greater than 0`),
  );

const pricePerUnit = z.preprocess(
  emptyToUndefined,
  z
    .number({
      required_error: "Price per unit is required",
      invalid_type_error: "Price per unit must be a number",
    })
    .int("Price per unit must be a whole number of VND")
    .gt(0, "Price per unit must be greater than 0"),
);

const deliveryDate = z.preprocess(
  emptyToUndefined,
  z
    .string({
      required_error: "Delivery date is required",
      invalid_type_error: "Delivery date must be a date (YYYY-MM-DD)",
    })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Delivery date must be a date (YYYY-MM-DD)")
    .refine((s) => {
      const d = new Date(`${s}T00:00:00.000Z`);
      return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
    }, "Delivery date must be a valid date"),
);

const paymentTerms = z.preprocess(
  emptyToUndefined,
  z.enum(PAYMENT_TERMS, {
    errorMap: (_issue, ctx) => ({
      message:
        ctx.data === undefined
          ? "Payment terms is required"
          : `Payment terms must be one of: ${PAYMENT_TERMS.join(", ")}`,
    }),
  }),
);

// Unknown keys (including `status`) are stripped by zod's default object behaviour.
export const contractInputSchema = z.object({
  productName: requiredString("Product name"),
  quantity: positiveNumber("Quantity"),
  unit: requiredString("Unit"),
  pricePerUnit,
  deliveryDate,
  farmerName: requiredString("Farmer name"),
  enterpriseName: requiredString("Enterprise name"),
  paymentTerms,
});

export type ContractInput = z.infer<typeof contractInputSchema>;
