import { describe, expect, it } from "vitest";
import { rankerConfig } from "@/ranker";
import { createConsoleStore } from "@/ui/console-store";

function setup() {
  let now = 0;
  const store = createConsoleStore("2022-wc-final", () => now);
  /** Run frames of 16ms until `ms` of wall time has passed. */
  const run = (ms: number) => {
    const end = now + ms;
    while (now < end) {
      now = Math.min(end, now + 16);
      store.getState().frame(now);
    }
  };
  return { store, s: () => store.getState(), run };
}

const goalT = (clock: string) => {
  const { s } = setup();
  return s().store.fixture.events.find((e) => e.type === "goal" && e.clock === clock)!.t;
};

describe("console store", () => {
  it("starts paused at 0–0 with no cards", () => {
    const { s, run } = setup();
    run(1000);
    expect(s()).toMatchObject({ playing: false, cursor: -1, score: { home: 0, away: 0 } });
    expect(s().ranker.visible).toEqual([]);
  });

  it("shows the pre-match storylines on kickoff", () => {
    const { s, run } = setup();
    s().play();
    run(16);
    expect(s().ranker.visible.map((c) => c.text)).toContain("Messi makes his 26th World Cup appearance, a new record.");
  });

  it("updates the score and shows the facts when a goal is reached", () => {
    const { s, run } = setup();
    s().seek(goalT("23'") - 1);
    s().play();
    run(1100);
    expect(s().score).toEqual({ home: 1, away: 0 });
    expect(s().clock).toBe("23'");
    expect(s().recent[0].type).toBe("goal");
    expect(s().ranker.visible[0].text).toMatch(/^Messi is the first player/);
  });

  it("rebuilds state on a seek without a burst of old cards", () => {
    const { s, run } = setup();
    s().seek(goalT("118'") + 5);
    run(16);
    expect(s().score).toEqual({ home: 3, away: 3 });
    expect(s().ranker.visible).toEqual([]);
    s().seek(0);
    run(16);
    expect(s().score).toEqual({ home: 0, away: 0 });
  });

  it("freezes card expiry while paused", () => {
    const { s, run } = setup();
    s().play();
    run(16);
    const count = s().ranker.visible.length;
    s().pause();
    run(rankerConfig.ttlMs * 3);
    expect(s().ranker.visible).toHaveLength(count);
    s().play();
    run(rankerConfig.ttlMs + 100);
    expect(s().ranker.visible.length).toBeLessThan(count);
  });

  it("uses, pins and dismisses cards by position", () => {
    const { s, run } = setup();
    s().play();
    run(16);
    s().pause();
    const ids = () => s().ranker.visible.map((c) => c.id);
    const [first, second, third] = ids();
    expect(third).toBeDefined();

    s().takeCard(0);
    expect(s().ranker.said[0].id).toBe(first);
    expect(ids()).toEqual([second, third]);

    s().pinCard(1); // pinned cards move to the top
    expect(ids()).toEqual([third, second]);
    expect(s().ranker.visible[0].pinned).toBe(true);

    s().dismissCard(1);
    expect(ids()).toEqual([third]);
    expect(s().ranker.said.map((c) => c.id)).toEqual([first]);

    s().takeCard(9); // no card there: no-op
    expect(ids()).toEqual([third]);
  });

  it("steps speed up and down within the allowed speeds", () => {
    const { s } = setup();
    s().slower();
    expect(s().speed).toBe(1);
    s().faster();
    s().faster();
    expect(s().speed).toBe(16);
    for (let i = 0; i < 5; i++) s().faster();
    expect(s().speed).toBe(64);
  });

  it("plays to the end and stops", () => {
    const { s, run } = setup();
    s().setSpeed(64);
    s().play();
    run((s().duration / 64) * 1000 + 500);
    expect(s()).toMatchObject({ ended: true, playing: false, score: { home: 3, away: 3 } });
    expect(s().shootout).toMatchObject({ home: 4, away: 2 });
  });
});

describe("mic listener in the console", () => {
  it("moves a card the commentator says to the Said log and cools the topic", () => {
    const { s, run } = setup();
    s().play();
    run(16);
    const card = s().ranker.visible.find((c) => c.text.startsWith("Messi makes his 26th"))!;
    expect(card).toBeDefined();
    s().hear("And it's a 26th World Cup game for Lionel Messi, a record");
    expect(s().ranker.visible.map((c) => c.id)).not.toContain(card.id);
    expect(s().ranker.said[0].id).toBe(card.id);
    expect(s().ranker.saidTags["lionel-messi"]).toBeDefined();
    expect(s().heard[0]).toMatchObject({ factIds: [card.id], tags: ["lionel-messi"] });
  });

  it("keeps cards when the phrase only names a player, and remembers the last 3 phrases", () => {
    const { s, run } = setup();
    s().play();
    run(16);
    const before = s().ranker.visible.length;
    for (const p of ["Messi on the ball", "Mbappé waiting", "Di María wide", "Lloris ready"]) s().hear(p);
    expect(s().ranker.visible).toHaveLength(before);
    expect(s().heard.map((h) => h.text)).toEqual(["Lloris ready", "Di María wide", "Mbappé waiting"]);
    s().hear("   ");
    expect(s().heard).toHaveLength(3);
  });
});
