import { Router } from "express";
import type { Contract, Milestone } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { canStoreContractTotal, contractTotalVnd, CONTRACT_TOTAL_ERROR } from "../lib/money";
import { contractInputSchema, PAYMENT_TERMS } from "../schemas/contract";
import type { PaymentTerms } from "../schemas/contract";
import { buildMilestoneAmounts, confirmInputSchema, depositInputSchema, disputeInputSchema } from "../schemas/milestones";
import { ALLOWED_TRANSITIONS, isContractStatus, statusInputSchema } from "../schemas/status";

export const contractsRouter = Router();

type ContractWithMilestones = Contract & { milestones: Milestone[] };

const withMilestones = { milestones: { orderBy: { step: "asc" } } } as const;

function totalValueOf(c: Contract) {
  return contractTotalVnd(c.quantity, c.pricePerUnit);
}

function toResponse(c: ContractWithMilestones) {
  return {
    id: c.id,
    productName: c.productName,
    quantity: c.quantity,
    unit: c.unit,
    pricePerUnit: c.pricePerUnit,
    deliveryDate: c.deliveryDate.toISOString().slice(0, 10),
    farmerName: c.farmerName,
    enterpriseName: c.enterpriseName,
    paymentTerms: c.paymentTerms,
    status: c.status,
    totalValue: totalValueOf(c),
    depositedAmount: c.depositedAmount,
    releasedAmount: c.releasedAmount,
    milestones: c.milestones.map((m) => ({
      id: m.id,
      step: m.step,
      amount: m.amount,
      confirmedByFarmer: m.confirmedByFarmer,
      confirmedByEnterprise: m.confirmedByEnterprise,
      released: m.released,
      disputed: m.disputed,
      disputeReason: m.disputeReason,
      disputedBy: m.disputedBy,
    })),
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

// Non-numeric or non-positive ids can never exist, so they are treated as not found.
function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function parseBody(body: unknown) {
  const result = contractInputSchema.safeParse(body ?? {});
  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Invalid request body" } as const;
  }
  const { deliveryDate, ...rest } = result.data;
  return { data: { ...rest, deliveryDate: new Date(`${deliveryDate}T00:00:00.000Z`) } } as const;
}

contractsRouter.get("/", async (_req, res) => {
  const contracts = await prisma.contract.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: withMilestones,
  });
  res.json(contracts.map(toResponse));
});

contractsRouter.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const contract = id === null ? null : await prisma.contract.findUnique({ where: { id }, include: withMilestones });
  if (!contract) {
    res.status(404).json({ error: "Contract not found" });
    return;
  }
  res.json(toResponse(contract));
});

contractsRouter.post("/", async (req, res) => {
  const parsed = parseBody(req.body);
  if ("error" in parsed) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  const created = await prisma.contract.create({
    data: { ...parsed.data, status: "draft" },
    include: withMilestones,
  });
  res.status(201).json(toResponse(created));
});

contractsRouter.put("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const existing = id === null ? null : await prisma.contract.findUnique({ where: { id }, include: withMilestones });
  if (!existing || id === null) {
    res.status(404).json({ error: "Contract not found" });
    return;
  }
  if (existing.status !== "draft") {
    res.status(400).json({ error: "Only a draft contract can be edited" });
    return;
  }
  const parsed = parseBody(req.body);
  if ("error" in parsed) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  const updated = await prisma.contract.update({
    where: { id },
    data: parsed.data,
    include: withMilestones,
  });
  res.json(toResponse(updated));
});

contractsRouter.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const existing = id === null ? null : await prisma.contract.findUnique({ where: { id }, include: withMilestones });
  if (!existing || id === null) {
    res.status(404).json({ error: "Contract not found" });
    return;
  }
  if (existing.status !== "draft") {
    res.status(400).json({ error: "Only a draft contract can be deleted" });
    return;
  }
  await prisma.contract.delete({ where: { id } });
  res.status(204).end();
});

// US-02: change status along the allowed flow only.
contractsRouter.patch("/:id/status", async (req, res) => {
  const id = parseId(req.params.id);
  const existing = id === null ? null : await prisma.contract.findUnique({ where: { id }, include: withMilestones });
  if (!existing || id === null) {
    res.status(404).json({ error: "Contract not found" });
    return;
  }
  const parsed = statusInputSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request body" });
    return;
  }
  const next = parsed.data.status;
  const allowed = isContractStatus(existing.status) ? ALLOWED_TRANSITIONS[existing.status] : [];
  if (!allowed.includes(next)) {
    res.status(400).json({ error: `Cannot change status from ${existing.status} to ${next}` });
    return;
  }
  if (next === "completed" && existing.milestones.some((m) => !m.released)) {
    res.status(400).json({ error: "Cannot complete: every milestone must be released first" });
    return;
  }
  if (next === "signed") {
    // US-03: generate milestones from the payment terms in the same transaction as the status change.
    const terms = PAYMENT_TERMS.includes(existing.paymentTerms as PaymentTerms)
      ? (existing.paymentTerms as PaymentTerms)
      : null;
    if (terms === null) {
      res.status(400).json({ error: "Contract has invalid payment terms" });
      return;
    }
    const total = totalValueOf(existing);
    if (!canStoreContractTotal(total)) {
      res.status(400).json({ error: CONTRACT_TOTAL_ERROR });
      return;
    }
    const amounts = buildMilestoneAmounts(terms, total);
    const signed = await prisma.$transaction(async (tx) => {
      await tx.milestone.createMany({
        data: amounts.map((amount, i) => ({ contractId: existing.id, step: i + 1, amount })),
      });
      return tx.contract.update({ where: { id }, data: { status: next }, include: withMilestones });
    });
    res.json(toResponse(signed));
    return;
  }
  const updated = await prisma.contract.update({
    where: { id },
    data: { status: next },
    include: withMilestones,
  });
  res.json(toResponse(updated));
});

// US-03: record a deposit into escrow (simulated money).
contractsRouter.post("/:id/deposit", async (req, res) => {
  const id = parseId(req.params.id);
  const existing = id === null ? null : await prisma.contract.findUnique({ where: { id }, include: withMilestones });
  if (!existing || id === null) {
    res.status(404).json({ error: "Contract not found" });
    return;
  }
  if (existing.status !== "signed") {
    res.status(400).json({ error: "Deposits are only allowed on a signed contract" });
    return;
  }
  const parsed = depositInputSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request body" });
    return;
  }
  const total = totalValueOf(existing);
  if (!canStoreContractTotal(total)) {
    res.status(400).json({ error: CONTRACT_TOTAL_ERROR });
    return;
  }
  if (existing.depositedAmount + parsed.data.amount > total) {
    res.status(400).json({ error: `Deposit would exceed the total value (${total})` });
    return;
  }
  // One atomic UPDATE ... WHERE: the "does not exceed total" check and the increment happen
  // together, so parallel deposits cannot push the amount past the total value.
  const applied = await prisma.contract.updateMany({
    where: { id, status: "signed", depositedAmount: { lte: total - parsed.data.amount } },
    data: { depositedAmount: { increment: parsed.data.amount } },
  });
  if (applied.count === 0) {
    res.status(400).json({ error: `Deposit would exceed the total value (${total})` });
    return;
  }
  const updated = await prisma.contract.findUnique({ where: { id }, include: withMilestones });
  if (!updated) {
    res.status(404).json({ error: "Contract not found" });
    return;
  }
  res.json(toResponse(updated));
});

// US-04: find a contract and one of ITS milestones (a milestone id from another contract is "not found").
async function findMilestone(contractRaw: string, milestoneRaw: string) {
  const contractId = parseId(contractRaw);
  const milestoneId = parseId(milestoneRaw);
  const contract = contractId === null ? null : await prisma.contract.findUnique({ where: { id: contractId } });
  if (!contract || contractId === null) return { error: "Contract not found" } as const;
  const milestone = milestoneId === null ? null : await prisma.milestone.findFirst({ where: { id: milestoneId, contractId } });
  if (!milestone || milestoneId === null) return { error: "Milestone not found" } as const;
  return { contract, milestone, contractId, milestoneId } as const;
}

async function sendContract(res: import("express").Response, id: number) {
  const full = await prisma.contract.findUnique({ where: { id }, include: withMilestones });
  res.json(toResponse(full as ContractWithMilestones));
}

// US-04: one side confirms a milestone.
contractsRouter.post("/:id/milestones/:milestoneId/confirm", async (req, res) => {
  const found = await findMilestone(req.params.id, req.params.milestoneId);
  if ("error" in found) {
    res.status(404).json({ error: found.error });
    return;
  }
  const parsed = confirmInputSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request body" });
    return;
  }
  if (found.contract.status !== "signed") {
    res.status(400).json({ error: "Milestones can only be confirmed on a signed contract" });
    return;
  }
  const applied = await prisma.milestone.updateMany({
    where: { id: found.milestoneId, contractId: found.contractId, contract: { status: "signed" } },
    data: parsed.data.party === "farmer" ? { confirmedByFarmer: true } : { confirmedByEnterprise: true },
  });
  if (applied.count === 0) {
    res.status(409).json({ error: "Escrow state changed; refresh the contract and try again" });
    return;
  }
  await sendContract(res, found.contractId);
});

class EscrowStateChanged extends Error {}

// SQLite has one writer and one connection, so concurrent interactive transactions queue up and time out.
// Release requests are therefore run one after another inside this single server process
// (enough for the localhost demo; with PostgreSQL in Session 9 use row locks instead).
let releaseQueue: Promise<unknown> = Promise.resolve();
function runOneAtATime<T>(task: () => Promise<T>): Promise<T> {
  const next = releaseQueue.then(task, task);
  releaseQueue = next.catch(() => undefined);
  return next;
}

// US-04: release a milestone once both sides confirmed it and escrow holds enough money.
contractsRouter.post("/:id/milestones/:milestoneId/release", (req, res, next) => {
  runOneAtATime(async () => {
    const found = await findMilestone(req.params.id, req.params.milestoneId);
    if ("error" in found) {
      res.status(404).json({ error: found.error });
      return;
    }
    const { contract, milestone, contractId, milestoneId } = found;
    const reject = (message: string) => void res.status(400).json({ error: message });
    if (contract.status !== "signed") return reject("Milestones can only be released on a signed contract");
    if (milestone.released) return reject("Milestone is already released");
    if (milestone.disputed) return reject("A disputed milestone cannot be released");
    if (!milestone.confirmedByFarmer || !milestone.confirmedByEnterprise) {
      return reject("Both parties must confirm the milestone before it can be released");
    }
    if (contract.depositedAmount - contract.releasedAmount < milestone.amount) {
      return reject("Deposited amount is not enough to release this milestone");
    }
    // Recheck the release predicates at the writes. A stale balance must roll back the milestone change.
    const applied = await prisma.$transaction(async (tx) => {
      const marked = await tx.milestone.updateMany({
        where: {
          id: milestoneId, contractId, released: false, disputed: false,
          confirmedByFarmer: true, confirmedByEnterprise: true, contract: { status: "signed" },
        },
        data: { released: true },
      });
      if (marked.count === 0) return false;
      const escrow = await tx.contract.updateMany({
        where: {
          id: contractId, status: "signed", releasedAmount: contract.releasedAmount,
          depositedAmount: { gte: contract.releasedAmount + milestone.amount },
        },
        data: { releasedAmount: { increment: milestone.amount } },
      });
      if (escrow.count === 0) throw new EscrowStateChanged();
      return true;
    }).catch((error: unknown) => {
      if (error instanceof EscrowStateChanged) return false;
      throw error;
    });
    if (!applied) {
      res.status(409).json({ error: "Escrow state changed; refresh the contract and try again" });
      return;
    }
    await sendContract(res, contractId);
  }).catch(next);
});

// US-05: either side opens a dispute on an unreleased milestone; the money stays blocked.
contractsRouter.post("/:id/milestones/:milestoneId/dispute", async (req, res) => {
  const found = await findMilestone(req.params.id, req.params.milestoneId);
  if ("error" in found) {
    res.status(404).json({ error: found.error });
    return;
  }
  const parsed = disputeInputSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request body" });
    return;
  }
  const { contract, milestone, contractId, milestoneId } = found;
  if (contract.status !== "signed") {
    res.status(400).json({ error: "Disputes can only be opened on a signed contract" });
    return;
  }
  if (milestone.released) {
    res.status(400).json({ error: "A released milestone cannot be disputed" });
    return;
  }
  // One conditional UPDATE: of two parallel requests only one can win, and the first reason is kept.
  const applied = await prisma.milestone.updateMany({
    where: { id: milestoneId, contractId, released: false, disputed: false, contract: { status: "signed" } },
    data: { disputed: true, disputeReason: parsed.data.reason, disputedBy: parsed.data.party },
  });
  if (applied.count === 0) {
    const latest = await prisma.milestone.findUnique({ where: { id: milestoneId } });
    if (latest?.released || latest?.disputed) {
      res.status(400).json({
        error: latest.released ? "A released milestone cannot be disputed" : "Milestone is already disputed",
      });
    } else {
      res.status(409).json({ error: "Escrow state changed; refresh the contract and try again" });
    }
    return;
  }
  await sendContract(res, contractId);
});
