import { expect, test } from "@playwright/test";

test("landing page plays the demo and leads to the booth", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The stat worth saying, the second it matters.");
  const steps = page.getByRole("list", { name: "Demo moments" }).getByRole("button");
  await expect(steps).toHaveCount(9);
  await expect(steps.first()).toHaveAttribute("aria-current", "step");
  // It plays by itself…
  await expect(steps.nth(1)).toHaveAttribute("aria-current", "step", { timeout: 6000 });
  // …and stops when asked.
  await page.getByRole("button", { name: "Pause demo" }).click();
  await steps.nth(4).click();
  await page.waitForTimeout(4000);
  await expect(steps.nth(4)).toHaveAttribute("aria-current", "step");

  await page.getByRole("link", { name: "Open the booth" }).click();
  await expect(page.getByRole("heading", { name: "Pick a match" }).filter({ visible: true })).toBeVisible();
});
