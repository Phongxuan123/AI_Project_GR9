import { test, expect } from "@playwright/test";

test("dispute flow: a disputed milestone shows its reason and can no longer be released", async ({ page }) => {
  const product = `Hồ tiêu ${Date.now()}`;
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
  await row.getByRole("button", { name: "Mark pending" }).click();
  await row.getByRole("button", { name: "Mark signed" }).click();
  await expect(row.getByText("signed", { exact: true })).toBeVisible();

  const detail = page.getByRole("row").filter({ hasText: "Milestone 1" }).first();
  await detail.getByPlaceholder("Deposit amount (VND)").fill("30000000");
  await detail.getByRole("button", { name: "Record deposit" }).click();
  await expect(detail).toContainText("deposited 30.000.000");
  await detail.getByRole("button", { name: "Confirm milestone 1 as farmer" }).click();
  await detail.getByRole("button", { name: "Confirm milestone 1 as enterprise" }).click();

  // AC2: an empty reason is rejected on the page.
  await detail.getByRole("button", { name: "Dispute milestone 1" }).click();
  await detail.getByRole("button", { name: "Submit dispute" }).click();
  await expect(detail.getByText("Reason is required")).toBeVisible();

  // AC1: with a reason the milestone shows as disputed and the reason is visible.
  await detail.getByLabel("Dispute opened by").selectOption("enterprise");
  await detail.getByLabel("Dispute reason for milestone 1").fill("Wrong quantity delivered");
  await detail.getByRole("button", { name: "Submit dispute" }).click();
  await expect(detail).toContainText("Milestone 1: 15.000.000 VND (disputed)");
  await expect(detail).toContainText("disputed by enterprise: Wrong quantity delivered");

  // AC3: although both sides confirmed, milestone 1 can no longer be released; milestone 2 is not affected.
  await expect(detail.getByRole("button", { name: "Release milestone 1" })).toHaveCount(0);
  await expect(detail.getByRole("button", { name: "Release milestone 2" })).toBeVisible();
  await expect(detail).toContainText("released 0");
});
