import request from "supertest";
import { expect, it } from "vitest";
import { app } from "../src/app";
import { createSignedContract } from "./helpers";

it.each([200, 500])("accepts a Vietnamese reason of %i characters", async (length) => {
  const contract = await createSignedContract();
  const reason = "ệ".repeat(length);
  const response = await request(app).post(`/api/contracts/${contract.id}/milestones/${contract.milestones[0].id}/dispute`)
    .send({ party: "farmer", reason });
  expect(response.body).toMatchObject({ milestones: [{ disputeReason: reason }, {}] });
  expect(response.status).toBe(200);
});
