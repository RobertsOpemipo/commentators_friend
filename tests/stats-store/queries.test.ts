import { describe, expect, it } from "vitest";
import {
  clockMinute,
  countUpTo,
  goalsScore,
  momentumSeries,
  loadFixture,
  shootoutDecided,
  shootoutScore,
  winsWithNextKick,
  type Shootout,
} from "@/stats-store";

const store = loadFixture("2022-wc-final");
const events = store.fixture.events;
const idx = (pred: (e: (typeof events)[number]) => boolean, nth = 1) => {
  let seen = 0;
  return events.findIndex((e) => pred(e) && ++seen === nth);
};

describe("stats-store queries (2022 WC final)", () => {
  it("tracks the score through the match", () => {
    const secondMbappe = idx((e) => e.type === "goal" && e.playerId === "kylian-mbappe", 2);
    expect(goalsScore(store, secondMbappe)).toEqual({ home: 2, away: 2 });
    expect(goalsScore(store, events.length - 1)).toEqual({ home: 3, away: 3 });
  });

  it("counts a player's goals up to a point", () => {
    const hatTrick = idx((e) => e.type === "goal" && e.playerId === "kylian-mbappe", 3);
    expect(countUpTo(store, hatTrick, { type: "goal", playerId: "kylian-mbappe" })).toBe(3);
    expect(countUpTo(store, hatTrick - 1, { type: "goal", playerId: "kylian-mbappe" })).toBe(2);
  });

  it("scores the shootout: Argentina win 4–2", () => {
    const s = shootoutScore(store, events.length - 1);
    expect([s.home, s.away]).toEqual([4, 2]);
    expect(shootoutDecided(s)).toBe("home");
  });

  it("knows Montiel's kick was the winner", () => {
    const beforeMontiel = idx((e) => e.type === "shootout_kick" && e.playerId === "gonzalo-montiel") - 1;
    const s = shootoutScore(store, beforeMontiel);
    expect(shootoutDecided(s)).toBeNull();
    expect(winsWithNextKick(s, "home")).toBe(true);
  });

  it("reads broadcast clocks", () => {
    expect(clockMinute("23'")).toBe(23);
    expect(clockMinute("90+5'")).toBe(95);
    expect(clockMinute("HT")).toBeNull();
  });
});

describe("shootout rules", () => {
  const s = (home: number, away: number, hk: number, ak: number): Shootout => ({ home, away, kicks: { home: hk, away: ak } });

  it("is open while both sides can still win", () => {
    expect(shootoutDecided(s(3, 3, 4, 4))).toBeNull();
    expect(shootoutDecided(s(5, 5, 5, 5))).toBeNull();
  });

  it("ends early when one side can't catch up", () => {
    expect(shootoutDecided(s(3, 0, 3, 3))).toBe("home");
  });

  it("decides sudden death only on a completed pair", () => {
    expect(shootoutDecided(s(6, 5, 6, 5))).toBeNull();
    expect(shootoutDecided(s(6, 5, 6, 6))).toBe("home");
    expect(winsWithNextKick(s(5, 5, 6, 6), "home")).toBe(false); // away still kicks
    expect(winsWithNextKick(s(6, 5, 6, 5), "away")).toBe(false); // away scoring only levels it
  });
});

describe("momentumSeries", () => {
  it("tracks the basketball margin to the final 89–93", () => {
    const m = momentumSeries(loadFixture("2016-finals-g7"));
    expect(m.label).toBe("Score margin");
    expect(m.points[0].value).toBe(0);
    expect(m.points.at(-1)!.value).toBe(-4);
  });

  it("steps UFC strikes at round totals and the finish", () => {
    const m = momentumSeries(loadFixture("ufc-205-main-event"));
    expect(m.points.map((p) => p.value)).toEqual([0, -12, -23]);
  });

  it("sums football xG per side and keeps time order", () => {
    const m = momentumSeries(loadFixture("2022-wc-final"));
    expect(m.points.length).toBeGreaterThan(5);
    for (let i = 1; i < m.points.length; i++) expect(m.points[i].t).toBeGreaterThanOrEqual(m.points[i - 1].t);
  });
});
