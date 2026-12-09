import request from "supertest";
import { expect, it } from "vitest";
import { app } from "../src/app";
import { createContract, setStatus } from "./helpers";

it("includes cancelled and active contracts in the collection", async () => {
  const cancelled = await createContract();
  const draft = await createContract({ productName: "Brown rice" });
  const transition = await setStatus(cancelled.id, "cancelled");
  expect(transition.status).toBe(200);
  const detail = await request(app).get(`/api/contracts/${cancelled.id}`).expect(200);
  expect(detail.body).toMatchObject({ id: cancelled.id, status: "cancelled" });

  const list = await request(app).get("/api/contracts").expect(200);
  expect(list.body).toEqual(expect.arrayContaining([
    expect.objectContaining({ id: cancelled.id, status: "cancelled" }),
    expect.objectContaining({ id: draft.id, status: "draft" }),
  ]));
});
