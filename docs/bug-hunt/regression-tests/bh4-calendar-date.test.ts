import request from "supertest";
import { expect, it } from "vitest";
import { app } from "../src/app";
import { validContract } from "./helpers";

it.each(["2026-02-31", "2026-04-31"])("rejects the impossible calendar date %s", async (deliveryDate) => {
  const response = await request(app).post("/api/contracts").send({ ...validContract, deliveryDate });
  expect(response.body).toEqual({ error: "Delivery date must be a valid date" });
  expect(response.status).toBe(400);
  const list = await request(app).get("/api/contracts").expect(200);
  expect(list.body).toEqual([]);
});

it("keeps a valid leap day as entered", async () => {
  const deliveryDate = "2028-02-29";
  const response = await request(app).post("/api/contracts").send({ ...validContract, deliveryDate }).expect(201);
  expect(response.body.deliveryDate).toBe(deliveryDate);
});
