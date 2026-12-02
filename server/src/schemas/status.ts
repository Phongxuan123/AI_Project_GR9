import { z } from "zod";

export const CONTRACT_STATUSES = [
  "draft",
  "pending",
  "signed",
  "completed",
  "cancelled",
] as const;
export type ContractStatus = (typeof CONTRACT_STATUSES)[number];

// US-02: the only allowed transitions. completed and cancelled are final.
export const ALLOWED_TRANSITIONS: Record<ContractStatus, readonly ContractStatus[]> = {
  draft: ["pending", "cancelled"],
  pending: ["signed", "cancelled"],
  signed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export function isContractStatus(value: string): value is ContractStatus {
  return (CONTRACT_STATUSES as readonly string[]).includes(value);
}

export const statusInputSchema = z.object({
  status: z.enum(CONTRACT_STATUSES, {
    errorMap: (_issue, ctx) => ({
      message:
        ctx.data === undefined
          ? "Status is required"
          : `Status must be one of: ${CONTRACT_STATUSES.join(", ")}`,
    }),
  }),
});
