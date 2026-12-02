import { beforeEach, afterAll } from "vitest";
import { prisma } from "../src/lib/prisma";

// Every test starts from an empty database.
beforeEach(async () => {
  await prisma.milestone.deleteMany();
  await prisma.contract.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
