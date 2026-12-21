import { expect, test, type Page } from "@playwright/test";

/** Next keeps the previous route mounted but hidden, so only look at what is on screen. */
const shown = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true });

async function seekAndPlay(page: Page, t: number, speed: string) {
  await page.getByRole("slider", { name: "Replay position" }).filter({ visible: true }).fill(String(t));
  await page.getByRole("button", { name: speed, exact: true }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "Play replay" }).filter({ visible: true }).click();
}

test("switches between all three matches from the picker", async ({ page }) => {
  await page.goto("/booth");
  await expect(page.getByRole("heading", { name: "Pick a match" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Open the booth/ })).toHaveCount(3);

  // Basketball: Kyrie's go-ahead three, 53 seconds left in Game 7.
  await page.getByRole("link", { name: /Cavaliers at Warriors/ }).click();
  await expect(page).toHaveURL(/\/booth\/basketball\/2016-finals-g7$/);
  await expect(shown(page, "scoreboard")).toHaveText(/GSW\s*0–0\s*CLE/);
  await seekAndPlay(page, 2900, "4× speed");
  await expect(shown(page, "scoreboard")).toHaveText(/GSW\s*89–92\s*CLE/);
  await expect(shown(page, "fact-card").filter({ hasText: "Kyrie gives Cleveland the lead with 53 seconds left." })).toBeVisible();

  // UFC: the round 2 finish.
  await page.getByRole("link", { name: "Change match" }).filter({ visible: true }).click();
  await page.getByRole("link", { name: /Alvarez v McGregor/ }).click();
  await expect(page).toHaveURL(/\/booth\/ufc\/ufc-205-main-event$/);
  await expect(shown(page, "scoreboard")).toHaveText(/ALV\s*KD\s*0–0\s*MCG/);
  await seekAndPlay(page, 440, "16× speed");
  await expect(shown(page, "scoreboard")).toHaveText(/ALV\s*KD\s*0–3\s*MCG/);
  await expect(shown(page, "fact-card").filter({ hasText: "McGregor wins by KO/TKO" })).toBeVisible();

  // And back to football.
  await page.getByRole("link", { name: "Change match" }).filter({ visible: true }).click();
  await page.getByRole("link", { name: /Argentina v France/ }).click();
  await expect(shown(page, "scoreboard")).toHaveText(/ARG\s*0–0\s*FRA/);
});
