import { Router } from "express";
import type { Contract } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { contractInputSchema } from "../schemas/contract";

export const contractsRouter = Router();

function toResponse(c: Contract) {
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
    totalValue: Math.round(c.quantity * c.pricePerUnit),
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
  });
  res.json(contracts.map(toResponse));
});

contractsRouter.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const contract = id === null ? null : await prisma.contract.findUnique({ where: { id } });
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
  const created = await prisma.contract.create({ data: { ...parsed.data, status: "draft" } });
  res.status(201).json(toResponse(created));
});

contractsRouter.put("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const existing = id === null ? null : await prisma.contract.findUnique({ where: { id } });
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
  const updated = await prisma.contract.update({ where: { id }, data: parsed.data });
  res.json(toResponse(updated));
});

contractsRouter.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const existing = id === null ? null : await prisma.contract.findUnique({ where: { id } });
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
