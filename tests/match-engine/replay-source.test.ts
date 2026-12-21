import { describe, expect, it } from "vitest";
import { ReplaySource } from "@/match-engine";
import { fixtureSchema, loadFixture, type FixtureInput } from "@/stats-store";

const fixture = fixtureSchema.parse({
  id: "tiny",
  sport: "football",
  title: "A v B",
  competition: "Test",
  date: "2024-01-01",
  venue: "Here",
  source: "test",
  sides: [
    { id: "home", name: "A", shortName: "A" },
    { id: "away", name: "B", shortName: "B" },
  ],
  participants: [
    { id: "a", name: "A", shortName: "A", side: "home" },
    { id: "b", name: "B", shortName: "B", side: "away" },
  ],
  events: [
    { id: "e1", t: 0, clock: "1'", type: "kickoff" },
    { id: "e2", t: 10, clock: "1'", type: "goal", side: "home", playerId: "a" },
    { id: "e3", t: 20, clock: "1'", type: "goal", side: "away", playerId: "b" },
    { id: "e4", t: 30, clock: "FT", type: "full_time" },
  ],
} satisfies FixtureInput);

function setup() {
  let now = 0;
  const source = new ReplaySource(fixture, () => now);
  const advance = (ms: number) => {
    now += ms;
    return source.tick();
  };
  return { source, advance };
}

const ids = (tick: { events: { id: string }[] }) => tick.events.map((e) => e.id);

describe("ReplaySource", () => {
  it("emits nothing while paused", () => {
    const { advance } = setup();
    expect(ids(advance(60_000))).toEqual([]);
  });

  it("emits each event exactly once, in order", () => {
    const { source, advance } = setup();
    source.play();
    expect(ids(advance(0))).toEqual(["e1"]);
    expect(ids(advance(9_000))).toEqual([]);
    expect(ids(advance(1_000))).toEqual(["e2"]);
    expect(ids(advance(1_000))).toEqual([]);
    expect(ids(advance(100_000))).toEqual(["e3", "e4"]);
  });

  it("scales time by speed, without drift on speed change", () => {
    const { source, advance } = setup();
    source.play();
    advance(5_000); // t = 5
    source.setSpeed(4);
    const tick = advance(1_250); // + 5s of replay
    expect(tick.t).toBeCloseTo(10);
    expect(ids(tick)).toEqual(["e2"]);
  });

  it("holds position across pause and resume", () => {
    const { source, advance } = setup();
    source.play();
    advance(15_000);
    source.pause();
    expect(advance(60_000).t).toBe(15);
    source.play();
    expect(ids(advance(5_000))).toEqual(["e3"]);
  });

  it("seeks silently and flags a reset", () => {
    const { source, advance } = setup();
    source.seek(25);
    const tick = advance(0);
    expect(tick).toMatchObject({ events: [], cursor: 2, reset: true, t: 25 });
    expect(advance(0).reset).toBe(false);

    source.seek(5); // backwards
    expect(advance(0)).toMatchObject({ cursor: 0, reset: true });
    source.play();
    expect(ids(advance(5_000))).toEqual(["e2"]);
  });

  it("stops at the end and restarts from 0 on play", () => {
    const { source, advance } = setup();
    source.play();
    const last = advance(1_000_000);
    expect(last.ended).toBe(true);
    expect(source.playing).toBe(false);
    source.play();
    const tick = advance(0);
    expect(tick.reset).toBe(true);
    expect(tick.t).toBe(0);
    expect(ids(tick)).toEqual(["e1"]); // kickoff shows again on a restart
  });

  it("replays the real 2022 final at 64x, frame by frame, each event once", () => {
    let now = 0;
    const { fixture: real } = loadFixture("2022-wc-final");
    const source = new ReplaySource(real, () => now);
    source.setSpeed(64);
    source.play();
    const seen: string[] = [];
    let tick;
    do {
      now += 16; // one 60fps frame
      tick = source.tick();
      seen.push(...tick.events.map((e) => e.id));
    } while (!tick.ended);
    expect(seen).toEqual(real.events.map((e) => e.id));
    // 8960s of replay at 64x is about 2.3 minutes of wall time.
    expect(now / 1000).toBeCloseTo(real.events.at(-1)!.t / 64, 0);
  });
});
