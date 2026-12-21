import { expect, test } from "@playwright/test";

test.describe("spotting board", () => {
  test("prep page shows both sides, names to say, and keeps your notes", async ({ page }) => {
    await page.goto("/prep/football/2022-wc-final");
    const main = page.getByRole("main").filter({ visible: true });
    await expect(main.getByRole("heading", { level: 1 })).toHaveText("Argentina v France");
    await expect(main.getByRole("heading", { name: "Argentina", exact: true })).toBeVisible();
    await expect(main.getByRole("heading", { name: "France", exact: true })).toBeVisible();
    await expect(main.getByText("em-bap-PAY")).toBeVisible();
    await expect(main.getByText("Storylines going in")).toBeVisible();

    await main.getByRole("textbox", { name: "Your note on Lionel Messi" }).fill("Ask about 2014 final");
    await main.getByRole("textbox", { name: "Your notes" }).fill("Mention the 36-year wait");
    await page.reload();
    const again = page.getByRole("main").filter({ visible: true });
    await expect(again.getByRole("textbox", { name: "Your note on Lionel Messi" })).toHaveValue("Ask about 2014 final");
    await expect(again.getByRole("textbox", { name: "Your notes" })).toHaveValue("Mention the 36-year wait");
  });

  test("S opens the board in the booth, and a player near a milestone pulses", async ({ page }) => {
    await page.goto("/booth/football/2022-wc-final");
    await expect(page.locator("html")).toHaveAttribute("data-sport", "football");

    await page.keyboard.press("s");
    const panel = page.getByRole("complementary", { name: "Spotting board" });
    await expect(panel).toBeVisible();
    await expect(panel.getByText("Nothing close yet")).toBeVisible();

    // Just after Mbappé's second goal (81', replay time 5343 s).
    await page.getByRole("slider", { name: "Replay position" }).fill("5350");
    await expect(panel.getByTestId("on-watch")).toContainText("Hat-trick watch: Mbappé has 2 goals.");
    const mbappe = panel.getByTestId("board-player").filter({ hasText: "Kylian Mbappé" });
    await expect(mbappe).toHaveAttribute("data-watch", "true");

    await page.keyboard.press("s");
    await expect(panel).toBeHidden();
  });

  test("basketball and UFC boards have numbers and a fight card", async ({ page }) => {
    await page.goto("/prep/basketball/2016-finals-g7");
    const main = page.getByRole("main").filter({ visible: true });
    await expect(main.getByTestId("board-player").filter({ hasText: "LeBron James" })).toContainText("Small forward");
    await page.goto("/prep/ufc/ufc-205-main-event");
    const ufc = page.getByRole("main").filter({ visible: true });
    await expect(ufc.getByRole("region", { name: "Conor McGregor" })).toContainText("Reach, inches");
  });
});
