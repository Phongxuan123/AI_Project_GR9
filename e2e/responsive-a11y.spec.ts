import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

test.use({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, locale: "en-US" });

async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) {
      const visibleFocus = await target.evaluate((element) => {
        const { outlineWidth, outlineStyle, boxShadow } = getComputedStyle(element);
        return (parseFloat(outlineWidth) > 0 && !["none", "hidden"].includes(outlineStyle)) || boxShadow !== "none";
      });
      expect(visibleFocus, "the focused control has a visible ring").toBe(true);
      return;
    }
    await page.keyboard.press("Tab");
  }
  throw new Error(`Control was not reachable by Tab: ${await target.evaluate((element) => element.outerHTML)}`);
}

async function checkControls(page: Page) {
  for (const control of await page.locator("input, select, textarea").all()) {
    await expect(control).toHaveAccessibleName(/\S/);
    expect(await control.evaluate((element) => Boolean((element as HTMLInputElement).labels?.length))).toBe(true);
  }
  for (const button of await page.getByRole("button").all()) {
    await expect(button).toHaveAccessibleName(/\S/);
  }
  expect(await page.locator("main div").evaluateAll((nodes) => nodes.some((node) => (node as HTMLElement).onclick !== null))).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
}

test("a keyboard user can create, sign, fund and release a milestone at 375 px", async ({ page }) => {
  const product = `Gạo thơm đồng bằng ${Date.now()}`;
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Contracts" })).toHaveAttribute("aria-busy", "false");
  await checkControls(page);

  await tabTo(page, page.getByRole("button", { name: "New contract" }));
  await page.keyboard.press("Enter");

  const fields = [
    ["Product name", product],
    ["Quantity", "500"],
    ["Unit", "kg"],
    ["Price per unit", "60000"],
    ["Delivery date", "12302026"],
    ["Farmer name", "Nguyen Van An"],
    ["Enterprise name", "Hop tac xa Lua Viet"],
  ];
  for (const [name, value] of fields) {
    await tabTo(page, page.getByLabel(name, { exact: true }));
    if (name === "Delivery date") await page.keyboard.type(value);
    else await page.keyboard.insertText(value);
  }
  await expect(page.getByLabel("Delivery date")).toHaveValue("2026-12-30");

  const terms = page.getByLabel("Payment terms");
  const create = page.getByRole("button", { name: "Create contract" });
  await tabTo(page, terms);
  await page.keyboard.press("ArrowDown");
  await expect(terms).toHaveValue("50_50");
  await tabTo(page, create);
  await page.keyboard.press("Shift+Tab");
  await expect(terms).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(create).toBeFocused();
  await page.keyboard.press("Space");

  const row = page.getByRole("row").filter({ hasText: product });
  await expect(row.getByText("draft", { exact: true })).toBeVisible();
  for (const next of ["pending", "signed"]) {
    await tabTo(page, row.getByRole("button", { name: `Mark ${next}` }));
    await page.keyboard.press("Enter");
    await expect(row.getByText(next, { exact: true })).toBeVisible();
  }

  const escrow = row.locator("xpath=following-sibling::tr[1]");
  await tabTo(page, escrow.getByLabel("Deposit amount (VND)"));
  await page.keyboard.insertText("30000000");
  await tabTo(page, escrow.getByRole("button", { name: "Record deposit" }));
  await page.keyboard.press("Space");
  await expect(escrow).toContainText("deposited 30.000.000");

  await tabTo(page, escrow.getByRole("button", { name: "Dispute milestone 1" }));
  await page.keyboard.press("Enter");
  await expect(escrow.getByLabel("Dispute reason for milestone 1")).toBeVisible();
  await checkControls(page);
  await tabTo(page, escrow.getByRole("button", { name: "Cancel dispute" }));
  await page.keyboard.press("Enter");

  for (const party of ["farmer", "enterprise"]) {
    await tabTo(page, escrow.getByRole("button", { name: `Confirm milestone 1 as ${party}` }));
    await page.keyboard.press("Enter");
    await expect(escrow.getByText(`${party} confirmed`, { exact: true })).toBeVisible();
  }
  await tabTo(page, escrow.getByRole("button", { name: "Release milestone 1" }));
  await page.keyboard.press("Enter");
  await expect(escrow).toContainText("Milestone 1: 15.000.000 VND (released)");
  await checkControls(page);
});
