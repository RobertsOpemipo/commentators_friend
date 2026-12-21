import { expect, test } from "@playwright/test";

/**
 * Headless Chromium can't hear, so a stand-in speech engine is installed before the page loads.
 * window.__say(text) delivers a finished phrase; window.__deny() makes the mic permission fail.
 */
const FAKE_SPEECH = () => {
  type Handlers = { onresult?: (e: unknown) => void; onerror?: (e: unknown) => void; onstart?: () => void; onend?: () => void };
  let current: Handlers | null = null;
  let deny = false;
  class FakeRecognition {
    lang = "";
    continuous = false;
    interimResults = false;
    onresult = null;
    onerror = null;
    onstart = null;
    onend = null;
    start() {
      current = this as unknown as Handlers;
      setTimeout(() => (deny ? current?.onerror?.({ error: "not-allowed" }) : current?.onstart?.()), 10);
    }
    stop() {}
    abort() {
      current = null;
    }
  }
  const w = window as unknown as Record<string, unknown>;
  w.SpeechRecognition = FakeRecognition;
  w.webkitSpeechRecognition = FakeRecognition;
  w.__say = (text: string) =>
    current?.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal: true })] });
  w.__deny = () => {
    deny = true;
  };
};

test.describe("mic listener", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(FAKE_SPEECH);
    await page.goto("/booth/football/2022-wc-final");
    await expect(page.locator("html")).toHaveAttribute("data-sport", "football");
  });

  test("M listens, and a card said out loud moves to the Said log", async ({ page }) => {
    await page.keyboard.press("Space");
    const card = page.getByTestId("fact-card").filter({ hasText: "26th World Cup appearance" });
    await expect(card).toBeVisible();
    await page.keyboard.press("Space");

    await page.keyboard.press("m");
    await expect(page.getByRole("button", { name: "Listening" })).toBeVisible();
    await page.evaluate(() => (window as unknown as { __say: (t: string) => void }).__say("Lionel Messi, a record 26th World Cup appearance"));

    await expect(card).toHaveCount(0);
    await expect(page.getByTestId("said-log")).toContainText("26th World Cup appearance");
    await expect(page.getByTestId("said-log")).toContainText("(heard)");
    await expect(page.getByTestId("heard")).toContainText("matched 1 card");

    await page.keyboard.press("m");
    await expect(page.getByRole("button", { name: "Mic off" })).toBeVisible();
  });

  test("a refused mic permission says so, and the booth still works", async ({ page }) => {
    await page.evaluate(() => (window as unknown as { __deny: () => void }).__deny());
    await page.keyboard.press("m");
    await expect(page.getByRole("button", { name: "Mic blocked" })).toBeVisible();
    await page.keyboard.press("Space");
    await expect(page.getByTestId("fact-card").first()).toBeVisible();
  });
});

test("no mic button, and M does nothing, where the browser can't recognise speech", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    delete w.SpeechRecognition;
    delete w.webkitSpeechRecognition;
  });
  await page.goto("/booth/football/2022-wc-final");
  await expect(page.locator("html")).toHaveAttribute("data-sport", "football");
  await expect(page.getByRole("button", { name: "Spotting board" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Mic/ })).toHaveCount(0);
  await page.keyboard.press("m");
  await expect(page.getByTestId("heard")).toHaveCount(0);
});
