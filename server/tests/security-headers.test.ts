import request from "supertest";
import { expect, it } from "vitest";
import { app } from "../src/app";

it("omits the framework identification header", async () => {
  const response = await request(app).get("/api/contracts").expect(200);
  expect(response.headers["x-powered-by"]).toBeUndefined();
});

it.each([["/api/contracts", 200], ["/api/contracts/not-a-number", 404]] as const)(
  "applies API response protections to %s",
  async (path, status) => {
    const response = await request(app).get(path).expect(status);
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-frame-options"]).toBe("DENY");
    expect(response.headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(response.headers["referrer-policy"]).toBe("no-referrer");
  },
);
