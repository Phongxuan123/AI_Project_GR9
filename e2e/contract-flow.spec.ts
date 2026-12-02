import { test, expect } from "@playwright/test";

test("empty form is rejected on the page and creates nothing", async ({ page }) => {
  const posts: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST") posts.push(r.url());
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Create contract" }).click();
  await expect(page.getByText("Product name is required")).toBeVisible();
  expect(posts).toHaveLength(0);
});

test("main flow: create, sign, deposit, confirm by both sides, release", async ({ page }) => {
  const product = `Cà phê Robusta ${Date.now()}`;
  await page.goto("/");

  await page.getByLabel("Product name").fill(product);
  await page.getByLabel("Quantity", { exact: true }).fill("500");
  await page.getByLabel("Unit", { exact: true }).fill("kg");
  await page.getByLabel("Price per unit").fill("60000");
  await page.getByLabel("Delivery date").fill("2026-12-30");
  await page.getByLabel("Farmer name").fill("Nguyễn Văn A");
  await page.getByLabel("Enterprise name").fill("Công ty B");
  await page.getByLabel("Payment terms").selectOption("50_50");
  await page.getByRole("button", { name: "Create contract" }).click();

  const row = page.getByRole("row").filter({ hasText: product });
  await expect(row).toBeVisible();
  await expect(row.getByText("draft", { exact: true })).toBeVisible();
  await expect(row).toContainText("30.000.000"); // 500 kg x 60,000 VND

  await row.getByRole("button", { name: "Mark pending" }).click();
  await expect(row.getByText("pending", { exact: true })).toBeVisible();
  await row.getByRole("button", { name: "Mark signed" }).click();
  await expect(row.getByText("signed", { exact: true })).toBeVisible();

  // Milestones are generated on signing (50_50 -> 2 x 15,000,000); details sit in the row below.
  const detail = page.getByRole("row").filter({ hasText: "Milestone 1" }).first();
  await expect(detail).toContainText("Milestone 2");
  await detail.getByPlaceholder("Deposit amount (VND)").fill("30000000");
  await detail.getByRole("button", { name: "Record deposit" }).click();
  await expect(detail).toContainText("deposited 30.000.000");

  // Releasing before both sides confirmed shows the server's message.
  await detail.getByRole("button", { name: "Confirm milestone 1 as farmer" }).click();
  await detail.getByRole("button", { name: "Release milestone 1" }).click();
  await expect(page.getByRole("alert")).toContainText("Both parties must confirm");

  await detail.getByRole("button", { name: "Confirm milestone 1 as enterprise" }).click();
  await detail.getByRole("button", { name: "Release milestone 1" }).click();
  await expect(detail).toContainText("Milestone 1: 15.000.000 VND (released)");
  await expect(detail).toContainText("released 15.000.000");
  await expect(detail).not.toContainText("Milestone 2: 15.000.000 VND (released)");
});
