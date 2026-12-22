import { expect, test } from "@playwright/test";

test.describe("booth: 2022 World Cup final", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/booth/football/2022-wc-final");
    await expect(page.getByTestId("scoreboard")).toHaveText(/ARG\s*0–0\s*FRA/);
    // The booth's effects (shortcuts, ⌘K) run after hydration; this attribute is set by one of them.
    await expect(page.locator("html")).toHaveAttribute("data-sport", "football");
  });

  test("plays, shows cards, and uses and dismisses them by keyboard", async ({ page }) => {
    const cards = page.getByTestId("fact-card");
    await page.keyboard.press("Space");
    await expect(cards.first()).toBeVisible();
    await expect(cards.first()).toContainText(/26th World Cup appearance/);

    await page.keyboard.press("Space"); // pause so cards stay put
    const firstText = (await cards.first().getByTestId("fact-text").textContent())!;
    const before = await cards.count();
    await page.keyboard.press("1");
    await expect(page.getByTestId("said-log")).toContainText(firstText);
    await expect(cards).toHaveCount(before - 1);

    await page.keyboard.press("x");
    await expect(cards).toHaveCount(before - 2);
  });

  test("reaches Messi's opener and updates the score", async ({ page }) => {
    // Seek just before the 23rd minute, then play at 4x.
    const slider = page.getByRole("slider", { name: "Replay position" });
    await slider.fill("1340");
    await page.getByRole("button", { name: "4× speed", exact: true }).click();
    await page.getByRole("button", { name: "Play replay" }).click();
    await expect(page.getByTestId("scoreboard")).toHaveText(/ARG\s*1–0\s*FRA/);
    // The goal gets the broadcast sting across the score bug, which then clears.
    await expect(page.getByTestId("big-moment")).toContainText("Goal");
    await expect(page.getByTestId("big-moment")).toHaveCount(0, { timeout: 4000 });
    await expect(page.getByLabel("Match clock")).toHaveText("23'");
    await expect(page.getByTestId("fact-card").first()).toContainText("Messi is the first player");
  });

  test("buttons work without a keyboard", async ({ page }) => {
    await page.getByRole("button", { name: "Play replay" }).click();
    await expect(page.getByTestId("fact-card").first()).toBeVisible();
    await page.getByRole("button", { name: "Pause replay" }).click();
    await page.getByRole("button", { name: "Pin card 2" }).click();
    await expect(page.getByTestId("fact-card").first()).toContainText("Pinned");
    await page.getByRole("button", { name: "Use card 2" }).click();
    await expect(page.getByTestId("said-log")).not.toContainText("Cards you use land here");
  });
});

test("home page links straight to a match", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Argentina v France/ }).click();
  await expect(page).toHaveURL(/\/booth\/football\/2022-wc-final$/);
});
