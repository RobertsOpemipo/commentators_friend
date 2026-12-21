import { describe, expect, it } from "vitest";
import { fixtureSchema, loadFixture, pointsScore } from "@/stats-store";
import { factsForEvent } from "@/trigger-engine";
import raw from "@/stats-store/fixtures/basketball/2016-finals-g7.json";

const store = loadFixture("2016-finals-g7");
const events = store.fixture.events;
const texts = (i: number) => factsForEvent(store, i).map((f) => f.text);
const at = (clock: string, type: string) => {
  const i = events.findIndex((e) => e.clock === clock && e.type === type);
  if (i < 0) throw new Error(`no ${type} at ${clock}`);
  return i;
};
const all = events.flatMap((_, i) => texts(i));

describe("fixture: 2016 NBA Finals Game 7", () => {
  it("is valid and ends 93–89 to Cleveland", () => {
    expect(fixtureSchema.safeParse(raw).success).toBe(true);
    expect(pointsScore(store, events.length - 1)).toEqual({ home: 89, away: 93 });
  });
});

describe("basketball rules, against the public record", () => {
  it("calls Kyrie's go-ahead three and the scoring drought before it", () => {
    const t = texts(at("Q4 0:53", "made_3"));
    expect(t).toContain("Kyrie gives Cleveland the lead with 53 seconds left.");
    expect(t).toContain("The first points by either team in 3:46.");
    expect(t).toContain("Golden State need a three to tie, with 53 seconds left.");
  });

  it("calls The Block with the game tied", () => {
    expect(texts(at("Q4 1:50", "block"))).toContain("Block by LeBron on Iguodala, with the score tied at 89 and 1:50 left.");
  });

  it("tracks Draymond Green's shooting and points", () => {
    expect(all).toContain("Draymond is 5 of 5 from three.");
    expect(all).toContain("Draymond has 30 points.");
  });

  it("reports half-time and the result", () => {
    expect(all).toContain("Half-time: Golden State 49–42 Cleveland.");
    expect(all).toContain("Cleveland win 93–89.");
    expect(all).toContain("Draymond led all scorers with 32 points.");
    expect(all).toContain("LeBron James finishes with a triple-double: 27 points, 11 rebounds and 11 assists.");
  });

  it("counts lead changes and runs", () => {
    expect(all).toContain("The 20th lead change of the game.");
    expect(all.filter((t) => /are on a \d+–0 run/.test(t)).length).toBeGreaterThan(0);
  });

  it("uses the plain possessive for names ending in s", () => {
    expect(all).toContain("Speights' 2nd block of the game.");
  });
});
