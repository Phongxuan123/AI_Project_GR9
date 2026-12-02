import { test, expect } from "@playwright/test";

test("the app loads and shows the contracts page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Contracts/ }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Create contract" })).toBeVisible();
});
