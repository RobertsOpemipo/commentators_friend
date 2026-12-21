import { describe, expect, it } from "vitest";
import { fixtureSchema, loadFixture, sportScore } from "@/stats-store";
import { factsForEvent } from "@/trigger-engine";
import raw from "@/stats-store/fixtures/ufc/ufc-205-main-event.json";

const store = loadFixture("ufc-205-main-event");
const events = store.fixture.events;
const facts = events.flatMap((_, i) => factsForEvent(store, i));
const all = facts.map((f) => f.text);

describe("fixture: UFC 205 main event", () => {
  it("is valid, with McGregor's three knockdowns", () => {
    expect(fixtureSchema.safeParse(raw).success).toBe(true);
    expect(sportScore(store, events.length - 1)).toEqual({ home: 0, away: 3, label: "KD" });
  });
});

describe("UFC rules, against the public record", () => {
  it("calls each knockdown and counts them as milestones", () => {
    expect(all.filter((t) => t === "Knockdown! McGregor drops Alvarez.")).toHaveLength(3);
    const ms = facts.filter((f) => f.kind === "milestone" && !f.id.startsWith("note:")).map((f) => f.text);
    expect(ms).toEqual(["McGregor's 2nd knockdown of the fight.", "McGregor's 3rd knockdown of the fight."]);
  });

  it("summarises round 1 from the official totals", () => {
    expect(all).toContain("Round 1: McGregor landed 18 of 57 significant strikes, Alvarez 6 of 29.");
    expect(all).toContain("Alvarez landed 0 of 1 takedowns in round 1.");
    expect(all).toContain("Round 2. Significant strikes so far: McGregor 18, Alvarez 6.");
  });

  it("reports the finish", () => {
    expect(all).toContain("McGregor wins by KO/TKO (punches to head at distance) at 3:04 of round 2.");
    expect(all).toContain("McGregor out-landed Alvarez 32–9 in significant strikes.");
    expect(all).toContain("The fight lasted 8:04.");
  });
});
