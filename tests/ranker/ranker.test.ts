import { describe, expect, it } from "vitest";
import { dismiss, expire, initialRankerState, markSaid, offer, rankerConfig, togglePin, markUsed, type RankerState } from "@/ranker";
import { loadFixture, type Fact } from "@/stats-store";
import { factsForEvent } from "@/trigger-engine";

let n = 0;
const fact = (over: Partial<Fact> = {}): Fact => ({
  id: `f${++n}`,
  text: "A fact.",
  numbers: [],
  source: "test",
  kind: "fact",
  interest: 0.6,
  tags: [],
  t: 0,
  ...over,
});
const ids = (s: RankerState) => s.visible.map((c) => c.id);

describe("ranker", () => {
  it("shows at most 3 cards, best first", () => {
    const facts = [0.5, 0.9, 0.7, 0.8].map((interest, i) => fact({ id: `x${i}`, interest }));
    expect(ids(offer(initialRankerState(), facts, 0))).toEqual(["x1", "x3", "x2"]);
  });

  it("drops facts below the minimum score", () => {
    expect(ids(offer(initialRankerState(), [fact({ interest: rankerConfig.minScore - 0.01 })], 0))).toEqual([]);
  });

  it("offers each fact once, even after it expires", () => {
    const f = fact({ id: "once" });
    let s = offer(initialRankerState(), [f], 0);
    s = expire(s, rankerConfig.ttlMs + 1);
    expect(ids(s)).toEqual([]);
    expect(ids(offer(s, [f], rankerConfig.ttlMs + 2))).toEqual([]);
  });

  it("gives milestones a small bonus and a longer life", () => {
    const s = offer(initialRankerState(), [fact({ id: "plain", interest: 0.6 }), fact({ id: "ms", interest: 0.6, kind: "milestone" })], 0);
    expect(ids(s)).toEqual(["ms", "plain"]);
    const later = expire(s, rankerConfig.ttlMs + 1);
    expect(ids(later)).toEqual(["ms"]);
  });

  it("lets fresh facts replace aging cards of similar interest", () => {
    let s = offer(initialRankerState(), [0.7, 0.7, 0.7].map((interest, i) => fact({ id: `old${i}`, interest })), 0);
    s = offer(s, [fact({ id: "new", interest: 0.6 })], rankerConfig.ttlMs * 0.8);
    expect(ids(s)).toContain("new");
  });

  it("spreads coverage: a player shown recently is penalised", () => {
    let s = offer(initialRankerState(), [fact({ tags: ["messi"], t: 100 })], 0);
    const again = fact({ id: "again", tags: ["messi"], t: 150, interest: 0.5 });
    s = offer(s, [again], 1);
    expect(ids(s)).not.toContain("again"); // 0.5 − 0.15 < minScore
    const later = fact({ id: "later", tags: ["messi"], t: 400, interest: 0.5 });
    expect(ids(offer(s, [later], 2))).toContain("later");
  });

  it("never holds back a big fact because of the cooldown", () => {
    let s = offer(initialRankerState(), [fact({ tags: ["mbappe"], t: 100 })], 0);
    s = offer(s, [fact({ id: "big", tags: ["mbappe"], t: 110, interest: rankerConfig.cooldownExemptInterest })], 1);
    expect(s.visible.find((c) => c.id === "big")?.score).toBe(rankerConfig.cooldownExemptInterest);
  });

  it("does not count side tags towards the cooldown", () => {
    let s = offer(initialRankerState(), [fact({ tags: ["home"], t: 100 })], 0);
    s = offer(s, [fact({ id: "side", tags: ["home"], t: 110, interest: 0.45 })], 1);
    expect(ids(s)).toContain("side");
  });

  it("markUsed moves a card to the said log and cools its topic", () => {
    let s = offer(initialRankerState(), [fact({ id: "u", tags: ["mbappe"], t: 10 })], 0);
    s = markUsed(s, "u");
    expect(ids(s)).toEqual([]);
    expect(s.said.map((c) => c.id)).toEqual(["u"]);
    s = offer(s, [fact({ id: "related", tags: ["mbappe"], t: 200, interest: 0.65 })], 1);
    expect(ids(s)).not.toContain("related"); // 0.65 − 0.3 (said) − 0.15 (shown) < min
  });

  it("dismiss removes a card without logging it as said", () => {
    let s = offer(initialRankerState(), [fact({ id: "d" })], 0);
    s = dismiss(s, "d");
    expect(ids(s)).toEqual([]);
    expect(s.said).toEqual([]);
  });

  it("pinned cards stay through expiry and competition, and sort first", () => {
    let s = offer(initialRankerState(), [fact({ id: "p", interest: 0.5 }), fact({ id: "q", interest: 0.9 })], 0);
    s = togglePin(s, "p");
    expect(ids(s)[0]).toBe("p");
    s = expire(s, 10 * rankerConfig.ttlMs);
    expect(ids(s)).toEqual(["p"]);
    s = offer(s, [0.9, 0.9, 0.9].map((interest, i) => fact({ id: `z${i}`, interest })), 10 * rankerConfig.ttlMs);
    expect(ids(s)).toContain("p");
    s = togglePin(s, "p");
    expect(s.visible.find((c) => c.id === "p")?.pinned).toBe(false);
  });

  it("markSaid blocks fact ids and cools tags", () => {
    let s = offer(initialRankerState(), [fact({ id: "shown" })], 0);
    s = markSaid(s, { factIds: ["shown", "future"], tags: ["lautaro"], t: 50 });
    expect(ids(s)).toEqual([]);
    expect(ids(offer(s, [fact({ id: "future", interest: 1 })], 1))).toEqual([]);
    expect(ids(offer(s, [fact({ id: "l", tags: ["lautaro"], t: 60, interest: 0.6 })], 1))).toEqual([]);
  });

  it("returns the same state when nothing expires", () => {
    const s = offer(initialRankerState(), [fact()], 0);
    expect(expire(s, 1)).toBe(s);
  });
});

describe("ranker over the 2022 final (2s of wall time per event)", () => {
  const store = loadFixture("2022-wc-final");
  let s = initialRankerState();
  const screens = store.fixture.events.map((e, i) => {
    const now = i * 2000;
    s = offer(expire(s, now), factsForEvent(store, i), now);
    return { e, texts: s.visible.map((c) => c.text) };
  });
  const at = (pred: (e: (typeof screens)[number]["e"]) => boolean) => screens.find((x) => pred(x.e))!.texts;

  it("never shows more than 3 cards", () => {
    for (const x of screens) expect(x.texts.length).toBeLessThanOrEqual(3);
  });

  it("leads the hat-trick with the 1966 record", () => {
    const hatTrick = at((e) => e.type === "goal" && e.clock === "118'");
    expect(hatTrick[0]).toBe("The first hat-trick in a men's World Cup final since Geoff Hurst in 1966.");
  });

  it("puts Messi's every-round record on screen for his opener", () => {
    expect(at((e) => e.type === "goal" && e.clock === "23'")).toContain(
      "Messi is the first player to score in the group stage, last 16, quarter-final, semi-final and final of one World Cup.",
    );
  });

  it("shows Mbappé's quick double at 81'", () => {
    expect(at((e) => e.type === "goal" && e.clock === "81'")).toContain("Mbappé scores twice inside 2 minutes.");
  });

  it("ends on the result", () => {
    expect(screens.at(-1)!.texts[0]).toBe("Argentina win 4–2 on penalties after a 3–3 draw.");
  });
});
