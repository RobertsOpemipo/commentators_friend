import { describe, expect, it } from "vitest";
import { extractNumbers, listFixtures, loadFixture, type Fact } from "@/stats-store";
import { factsForEvent } from "@/trigger-engine";

const bySport = listFixtures().map(({ id, sport }) => {
  const store = loadFixture(id);
  return { id, sport, facts: store.fixture.events.flatMap((_, i) => factsForEvent(store, i)) };
});

/** A fact's type: the key after "<eventId>:", or the milestone key without its subject. */
const typeOf = (f: Fact) => (f.kind === "milestone" ? `ms:${f.id.slice(3).split("-")[0]}` : f.id.split(":")[1]);

describe("rules across every fixture", () => {
  for (const { id, facts } of bySport) {
    describe(id, () => {
      it("keeps numbers equal to the numbers in the text, with no broken text", () => {
        for (const f of facts) {
          expect(f.numbers).toEqual(extractNumbers(f.text));
          expect(f.text).not.toMatch(/undefined|NaN|null|\s{2}|\s\.$|s's\b/);
          expect(f.text.length).toBeLessThanOrEqual(130);
        }
      });

      it("gives every fact a unique id and fires at least one milestone", () => {
        const ids = facts.filter((f) => f.kind === "fact").map((f) => f.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(facts.some((f) => f.kind === "milestone")).toBe(true);
      });
    });
  }

  it("covers at least 25 fact types across the three sports", () => {
    const types = new Set(bySport.flatMap(({ sport, facts }) => facts.filter((f) => !f.id.startsWith("note:")).map((f) => `${sport}/${typeOf(f)}`)));
    expect(new Set(bySport.map((s) => s.sport))).toEqual(new Set(["football", "basketball", "ufc"]));
    expect(types.size).toBeGreaterThanOrEqual(25);
  });
});
