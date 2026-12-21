import { describe, expect, it } from "vitest";
import { figures, loadFixture, spottingBoard } from "@/stats-store";
import { watchAt } from "@/trigger-engine";

const wc = loadFixture("2022-wc-final");
const g7 = loadFixture("2016-finals-g7");
const ufc = loadFixture("ufc-205-main-event");
const at = (store: typeof wc, eventId: string) => store.indexOf(eventId);
const texts = (store: typeof wc, i: number, id: string) => (watchAt(store, i).get(id) ?? []).map((w) => w.text);

describe("spottingBoard", () => {
  it("splits each side into starters and bench, keeper first, then by shirt number", () => {
    const [arg, fra] = spottingBoard(wc).sides;
    expect(arg.name).toBe("Argentina");
    expect(arg.starters).toHaveLength(11);
    expect(fra.starters).toHaveLength(11);
    expect(arg.starters[0].name).toBe("Emiliano Martínez");
    const numbers = arg.starters.slice(1).map((p) => p.number!);
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    expect(arg.bench.every((p) => !p.starter)).toBe(true);
  });

  it("lists only the pre-match storylines", () => {
    const { storylines } = spottingBoard(g7);
    expect(storylines.length).toBe(4);
    expect(storylines.every((n) => !n.when)).toBe(true);
  });

  it("has a number, position and fight card data where the fixture has them", () => {
    expect(g7.person("lebron-james")).toMatchObject({ number: 23, position: "Small forward" });
    expect(figures(ufc.person("conor-mcgregor")!)).toEqual([
      { label: "Reach, inches", value: 74 },
      { label: "Age", value: 28 },
    ]);
    expect(figures(wc.person("lionel-messi")!).map((f) => f.label)).toContain("World Cup goals");
  });
});

describe("watchAt", () => {
  it("is empty before kick-off and after the final whistle", () => {
    expect(watchAt(wc, -1).size).toBe(0);
    expect(watchAt(wc, wc.fixture.events.length - 1).size).toBe(0);
  });

  it("puts a player on hat-trick watch at 2 goals and clears it at the third", () => {
    const second = at(wc, "e016-goal");
    expect(texts(wc, second, "kylian-mbappe")).toContain("Hat-trick watch: Mbappé has 2 goals.");
    const third = at(wc, "e035-goal");
    expect(texts(wc, third, "kylian-mbappe").some((t) => t.startsWith("Hat-trick"))).toBe(false);
  });

  it("keeps different watches on one player, with the latest of each kind", () => {
    const list = texts(wc, at(wc, "e035-goal"), "lionel-messi");
    expect(list).toEqual(["Hat-trick watch: Messi has 2 goals.", "Golden Boot race: Mbappé 8, Messi 7."]);
  });

  it("rings the player for a card warning, not the whole team", () => {
    const i = at(wc, "e007-yellow");
    expect(texts(wc, i, "enzo-fernandez")).toEqual(["Enzo is one yellow card from a red."]);
    expect(watchAt(wc, i).has("home")).toBe(false);
  });

  it("rings a side for team milestones", () => {
    expect(texts(g7, at(g7, "e115-made-3"), "home")).toEqual(["Golden State need a three to tie, with 53 seconds left."]);
  });

  it("returns the same object for the same moment, so the booth doesn't re-render", () => {
    expect(watchAt(ufc, 3)).toBe(watchAt(ufc, 3));
    expect(texts(ufc, 2, "conor-mcgregor")).toEqual(["McGregor's 2nd knockdown of the fight."]);
  });
});
