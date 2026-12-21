import { expect, test } from "@playwright/test";

test.describe("console interactions", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/booth/football/2022-wc-final");
    await expect(page.getByTestId("scoreboard")).toHaveText(/ARG\s*0–0\s*FRA/);
    // The booth's effects (shortcuts, ⌘K) run after hydration; this attribute is set by one of them.
    await expect(page.locator("html")).toHaveAttribute("data-sport", "football");
  });

  test("⌘K jumps to a player's next moment", async ({ page }) => {
    await page.keyboard.press("ControlOrMeta+k");
    const dialog = page.getByRole("dialog", { name: "Search commands" });
    await expect(dialog).toBeVisible();
    await page.keyboard.type("di maria");
    await expect(dialog.getByRole("option")).toHaveCount(1);
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    // Di María's first moment is the penalty he wins at 1253 s (21'); the jump lands 5 s before it.
    await expect(page.getByRole("button", { name: "Pause replay" })).toBeVisible();
    await expect(page.getByRole("slider", { name: "Replay position" })).toHaveValue(/^12[4-9]\d$/);
  });

  test("Escape closes the palette without doing anything", async ({ page }) => {
    await page.getByRole("button", { name: /Search/ }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByRole("button", { name: "Play replay" })).toBeVisible();
  });

  test("swiping a card left dismisses it", async ({ page }) => {
    await page.keyboard.press("Space");
    const cards = page.getByTestId("fact-card");
    await expect(cards.first()).toBeVisible();
    await page.keyboard.press("Space");
    const before = await cards.count();
    await cards.first().hover(); // waits until the card has finished springing in
    const box = (await cards.first().boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 100, box.y + box.height / 2, { steps: 5 });
    await page.mouse.move(box.x + box.width / 2 - 260, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(cards).toHaveCount(before - 1);
  });

  test("sounds are off by default and can be turned on", async ({ page }) => {
    const toggle = page.getByRole("button", { name: /Sounds/ });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  });

  test("no long tasks over 50 ms during a replay at 4×", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Long Tasks API is Chromium-only");
    await page.evaluate(() => {
      const w = window as unknown as { longTasks: number[] };
      w.longTasks = [];
      new PerformanceObserver((list) => list.getEntries().forEach((e) => w.longTasks.push(e.duration))).observe({ type: "longtask" });
    });
    await page.getByRole("slider", { name: "Replay position" }).fill("1200");
    await page.getByRole("button", { name: "4× speed", exact: true }).click();
    await page.getByRole("button", { name: "Play replay" }).click();
    await page.waitForTimeout(8000);
    const longTasks = await page.evaluate(() => (window as unknown as { longTasks: number[] }).longTasks);
    expect(longTasks, `long tasks (ms): ${longTasks.join(", ")}`).toEqual([]);
  });
});

test.describe("AI phraser without a key", () => {
  test("the route says it is off, and cards keep their template text", async ({ page, request }) => {
    const res = await request.post("/api/phrase", {
      data: { fixtureId: "2022-wc-final", factId: "note:x", text: "anything" },
    });
    expect(res.status()).toBe(204);
    expect(res.headers()["x-phraser"]).toBe("off");

    await page.goto("/booth/football/2022-wc-final");
    await expect(page.locator("html")).toHaveAttribute("data-sport", "football");
    await page.keyboard.press("Space");
    await expect(page.getByTestId("fact-text").first()).toContainText(/26th World Cup appearance/);
    await expect(page.getByText("AI wording, numbers checked")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /AI wording on/ })).toHaveAttribute("aria-pressed", "true");
  });
});
