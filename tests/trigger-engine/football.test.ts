import { describe, expect, it } from "vitest";
import { extractNumbers, loadFixture, type Fact } from "@/stats-store";
import { factsForEvent, ordinal } from "@/trigger-engine";

const store = loadFixture("2022-wc-final");
const events = store.fixture.events;
const all: { clock: string; facts: Fact[] }[] = events.map((e, i) => ({ clock: e.clock, facts: factsForEvent(store, i) }));
const flat = all.flatMap((x) => x.facts);

/** Texts produced by the nth event matching the predicate. */
function textsAt(pred: (e: (typeof events)[number]) => boolean, nth = 1): string[] {
  let seen = 0;
  const i = events.findIndex((e) => pred(e) && ++seen === nth);
  if (i < 0) throw new Error("event not found");
  return all[i].facts.map((f) => f.text);
}
const goalBy = (id: string) => (e: (typeof events)[number]) => e.type === "goal" && e.playerId === id;

describe("football rules: invariants over the whole final", () => {
  it("every fact's numbers are exactly the numbers in its text", () => {
    for (const f of flat) expect(f.numbers).toEqual(extractNumbers(f.text));
  });

  it("produces no broken text", () => {
    for (const f of flat) {
      expect(f.text).not.toMatch(/undefined|NaN|null|\s{2}|\s\.$/);
      expect(f.text.length).toBeLessThanOrEqual(130);
    }
  });

  it("gives every fact a unique id, except repeated milestone keys", () => {
    const ids = flat.filter((f) => f.kind === "fact").map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("covers at least 10 distinct fact types and has milestones", () => {
    // Fact ids are "<eventId>:<type>"; milestones are "ms:<type>-<subject>".
    const types = new Set(flat.filter((f) => f.kind === "fact" && !f.id.startsWith("note:")).map((f) => f.id.split(":")[1]));
    expect(types.size).toBeGreaterThanOrEqual(10);
    expect(flat.filter((f) => f.kind === "milestone").length).toBeGreaterThan(5);
  });

  it("brings pre-match storylines in on the first event", () => {
    expect(all[0].facts.map((f) => f.text)).toContain("Messi makes his 26th World Cup appearance, a new record.");
  });
});

describe("football rules: the public record", () => {
  it("Messi's opener", () => {
    expect(textsAt(goalBy("lionel-messi"))).toEqual(
      expect.arrayContaining([
        "Argentina lead 1–0.",
        "Messi's 6th goal of the tournament.",
        "Messi now has 12 World Cup goals.",
        "Messi scores from the spot.",
        "Golden Boot race: Messi 6, Mbappé 5.",
      ]),
    );
  });

  it("Mbappé's equaliser 2 minutes after his penalty", () => {
    expect(textsAt(goalBy("kylian-mbappe"), 2)).toEqual(
      expect.arrayContaining([
        "France level it at 2–2.",
        "France were 2 goals down and are level.",
        "Mbappé scores twice inside 2 minutes.",
        "Substitute Thuram sets it up.",
        "Hat-trick watch: Mbappé has 2 goals.",
      ]),
    );
  });

  it("Mbappé's hat-trick", () => {
    expect(textsAt(goalBy("kylian-mbappe"), 3)).toEqual(
      expect.arrayContaining([
        "Hat-trick for Mbappé!",
        "Mbappé's 8th goal of the tournament.",
        "Mbappé now has 12 World Cup goals.",
        "Mbappé scores from the spot again: 2 from 2 today.",
        "The first hat-trick in a men's World Cup final since Geoff Hurst in 1966.",
        "Golden Boot race: Mbappé 8, Messi 7.",
      ]),
    );
  });

  it("Giroud's booking from the bench", () => {
    expect(textsAt((e) => e.type === "yellow" && e.playerId === "olivier-giroud")).toContain(
      "Giroud is booked on the bench after being substituted.",
    );
  });

  it("does not warn about a second yellow for a player who is off the pitch", () => {
    expect(textsAt((e) => e.type === "yellow" && e.playerId === "olivier-giroud").join(" ")).not.toMatch(/one yellow card from a red/);
  });

  it("Martínez's save at 120+3'", () => {
    expect(textsAt((e) => e.type === "save")).toContain("Huge save by E. Martínez to deny Kolo Muani.");
  });

  it("the shootout pressure and result", () => {
    const kick = (id: string) => (e: (typeof events)[number]) => e.type === "shootout_kick" && e.playerId === id;
    expect(textsAt(kick("kingsley-coman"))).toContain("Coman's penalty is saved by E. Martínez!");
    expect(textsAt(kick("leandro-paredes"))).toContain("France must score to stay alive.");
    expect(textsAt(kick("randal-kolo-muani"))).toContain("Argentina are 1 kick from winning.");
    expect(textsAt(kick("gonzalo-montiel"))).toContain("Argentina win the shootout 4–2!");
    expect(all.at(-1)!.facts.map((f) => f.text)).toEqual(["Argentina win 4–2 on penalties after a 3–3 draw."]);
  });
});

describe("ordinal", () => {
  it.each([
    [1, "1st"], [2, "2nd"], [3, "3rd"], [4, "4th"], [11, "11th"], [12, "12th"], [13, "13th"], [21, "21st"], [22, "22nd"], [101, "101st"], [111, "111th"],
  ])("%i → %s", (n, s) => expect(ordinal(n)).toBe(s));
});
