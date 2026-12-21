import { describe, expect, it } from "vitest";
import { fixtureSchema, type FixtureInput } from "@/stats-store";
import wcFinal from "@/stats-store/fixtures/football/2022-wc-final.json";

const minimal = (): FixtureInput => ({
  id: "test-match",
  sport: "football",
  title: "A v B",
  competition: "Test",
  date: "2024-01-01",
  venue: "Somewhere",
  source: "test",
  sides: [
    { id: "home", name: "A", shortName: "A" },
    { id: "away", name: "B", shortName: "B" },
  ],
  participants: [
    { id: "a-one", name: "A One", shortName: "One", side: "home" },
    { id: "b-one", name: "B One", shortName: "One", side: "away" },
  ],
  events: [{ id: "e1", t: 0, clock: "1'", type: "kickoff" }],
});

describe("fixtureSchema", () => {
  it("accepts a minimal valid fixture", () => {
    expect(fixtureSchema.safeParse(minimal()).success).toBe(true);
  });

  it("rejects an event type from another sport", () => {
    const fx = minimal();
    fx.events.push({ id: "e2", t: 5, clock: "1'", type: "knockdown" });
    expect(fixtureSchema.safeParse(fx).success).toBe(false);
  });

  it("rejects events out of time order", () => {
    const fx = minimal();
    fx.events[0].t = 10;
    fx.events.push({ id: "e2", t: 5, clock: "1'", type: "goal" });
    const issues = fixtureSchema.safeParse(fx).error?.issues ?? [];
    expect(issues.map((i) => i.message)).toContain("events must be in time order");
  });

  it("rejects an unknown player reference", () => {
    const fx = minimal();
    fx.events.push({ id: "e2", t: 5, clock: "2'", type: "goal", playerId: "nobody" });
    expect(fixtureSchema.safeParse(fx).success).toBe(false);
  });

  it("rejects duplicate event ids", () => {
    const fx = minimal();
    fx.events.push({ id: "e1", t: 5, clock: "2'", type: "goal" });
    expect(fixtureSchema.safeParse(fx).success).toBe(false);
  });
});

describe("fixture: 2022 World Cup final", () => {
  const result = fixtureSchema.safeParse(wcFinal);

  it("is valid", () => {
    expect(result.error?.issues ?? []).toEqual([]);
  });

  it("matches the public record", () => {
    const fx = result.data!;
    const goals = fx.events.filter((e) => e.type === "goal");
    expect(goals.map((g) => `${g.clock} ${g.playerId}`)).toEqual([
      "23' lionel-messi",
      "36' angel-di-maria",
      "80' kylian-mbappe",
      "81' kylian-mbappe",
      "108' lionel-messi",
      "118' kylian-mbappe",
    ]);
    const kicks = fx.events.filter((e) => e.type === "shootout_kick");
    expect(kicks.map((k) => `${k.playerId}:${k.detail.scored}`)).toEqual([
      "kylian-mbappe:true",
      "lionel-messi:true",
      "kingsley-coman:false",
      "paulo-dybala:true",
      "aurelien-tchouameni:false",
      "leandro-paredes:true",
      "randal-kolo-muani:true",
      "gonzalo-montiel:true",
    ]);
    expect(fx.events.filter((e) => e.type === "yellow")).toHaveLength(8);
  });
});
