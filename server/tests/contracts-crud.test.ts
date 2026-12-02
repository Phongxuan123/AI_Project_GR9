import request from "supertest";
import { describe, it, expect } from "vitest";
import { app } from "../src/app";
import { createContract, setStatus, validContract } from "./helpers";

describe("US-01 create a contract", () => {
  it("AC1: creates a draft contract with the computed total value", async () => {
    const res = await request(app).post("/api/contracts").send(validContract);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      productName: "Cà phê Robusta",
      status: "draft",
      totalValue: 30_000_000,
      depositedAmount: 0,
      releasedAmount: 0,
      deliveryDate: "2026-12-30",
    });
  });

  it("stores the contract: it can be read back with the same values", async () => {
    const created = await createContract();
    const res = await request(app).get(`/api/contracts/${created.id}`);
    expect(res.status).toBe(200);
    expect(res.body.farmerName).toBe("Nguyễn Văn A");
    expect(res.body.enterpriseName).toBe("Công ty B");
  });

  it("ignores a status sent by the client: a new contract is always draft", async () => {
    const res = await request(app).post("/api/contracts").send({ ...validContract, status: "signed" });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("draft");
  });

  it("rounds the total value to whole VND (2.5 x 33333 = 83333)", async () => {
    const res = await request(app).post("/api/contracts").send({ ...validContract, quantity: 2.5, pricePerUnit: 33333 });
    expect(res.status).toBe(201);
    expect(res.body.totalValue).toBe(83_333);
  });

  it.each([
    ["productName", "Product name is required"],
    ["quantity", "Quantity is required"],
    ["unit", "Unit is required"],
    ["pricePerUnit", "Price per unit is required"],
    ["deliveryDate", "Delivery date is required"],
    ["farmerName", "Farmer name is required"],
    ["enterpriseName", "Enterprise name is required"],
    ["paymentTerms", "Payment terms is required"],
  ])("AC2: a missing %s returns 400 with the message '%s' and creates nothing", async (field, message) => {
    const body: Record<string, unknown> = { ...validContract };
    delete body[field];
    const res = await request(app).post("/api/contracts").send(body);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: message });
    expect((await request(app).get("/api/contracts")).body).toHaveLength(0);
  });

  it("rejects a whitespace-only product name", async () => {
    const res = await request(app).post("/api/contracts").send({ ...validContract, productName: "   " });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Product name is required");
  });

  it("rejects a quantity of 0 and a negative price", async () => {
    const q = await request(app).post("/api/contracts").send({ ...validContract, quantity: 0 });
    expect(q.status).toBe(400);
    expect(q.body.error).toBe("Quantity must be greater than 0");
    const p = await request(app).post("/api/contracts").send({ ...validContract, pricePerUnit: -5 });
    expect(p.status).toBe(400);
    expect(p.body.error).toBe("Price per unit must be greater than 0");
  });

  it("rejects payment terms outside the four allowed values", async () => {
    const res = await request(app).post("/api/contracts").send({ ...validContract, paymentTerms: "60_40" });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("50_50");
  });

  it("returns 400 'Invalid JSON body' for malformed JSON", async () => {
    const res = await request(app).post("/api/contracts").set("Content-Type", "application/json").send("{bad");
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid JSON body" });
  });
});

describe("US-01 read, edit and delete", () => {
  it("lists the newest contract first", async () => {
    await createContract({ productName: "First" });
    await createContract({ productName: "Second" });
    const res = await request(app).get("/api/contracts");
    expect(res.body.map((c: { productName: string }) => c.productName)).toEqual(["Second", "First"]);
  });

  it.each(["99999", "abc", "0", "-1"])("GET /api/contracts/%s returns 404", async (id) => {
    const res = await request(app).get(`/api/contracts/${id}`);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Contract not found" });
  });

  it("edits a draft contract and keeps the change after reading it again", async () => {
    const c = await createContract();
    const put = await request(app).put(`/api/contracts/${c.id}`).send({ ...validContract, productName: "Cà phê Arabica" });
    expect(put.status).toBe(200);
    expect((await request(app).get(`/api/contracts/${c.id}`)).body.productName).toBe("Cà phê Arabica");
  });

  it("refuses to edit or delete a contract that is no longer a draft, and leaves it unchanged", async () => {
    const c = await createContract();
    await setStatus(c.id, "pending");
    const put = await request(app).put(`/api/contracts/${c.id}`).send({ ...validContract, productName: "Changed" });
    expect(put.status).toBe(400);
    expect(put.body.error).toBe("Only a draft contract can be edited");
    const del = await request(app).delete(`/api/contracts/${c.id}`);
    expect(del.status).toBe(400);
    expect(del.body.error).toBe("Only a draft contract can be deleted");
    expect((await request(app).get(`/api/contracts/${c.id}`)).body.productName).toBe("Cà phê Robusta");
  });

  it("AC3: deleting a draft returns 204 and the contract is gone (404)", async () => {
    const c = await createContract();
    expect((await request(app).delete(`/api/contracts/${c.id}`)).status).toBe(204);
    expect((await request(app).get(`/api/contracts/${c.id}`)).status).toBe(404);
  });

  it("PUT on an unknown id returns 404", async () => {
    const res = await request(app).put("/api/contracts/99999").send(validContract);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Contract not found" }); // a missing route would also give 404, so check the body
  });
});
