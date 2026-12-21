import finalsG7 from "./fixtures/basketball/2016-finals-g7.json";
import wcFinal2022 from "./fixtures/football/2022-wc-final.json";
import ufc205 from "./fixtures/ufc/ufc-205-main-event.json";
import { fixtureSchema } from "./schema";
import type { Fixture, MatchEvent, Participant, SideId } from "./types";

export * from "./types";
export { extractNumbers } from "./types";
export { fixtureSchema, eventTypesBySport } from "./schema";
export * from "./queries";
export { spottingBoard, figures, type Board, type BoardSide } from "./board";

/** Every replayable match. Add new fixtures here. */
const RAW_FIXTURES: Record<string, unknown> = {
  "2022-wc-final": wcFinal2022,
  "2016-finals-g7": finalsG7,
  "ufc-205-main-event": ufc205,
};

export type FixtureSummary = Pick<Fixture, "id" | "sport" | "title" | "competition" | "date">;

/** A loaded fixture plus lookups. Read-only. */
export type Store = {
  fixture: Fixture;
  person: (id: string | undefined) => Participant | undefined;
  sideName: (side: SideId | undefined) => string;
  opposite: (side: SideId) => SideId;
  /** Index of an event in `fixture.events`. */
  indexOf: (eventId: string) => number;
};

const cache = new Map<string, Store>();

export function listFixtures(): FixtureSummary[] {
  return Object.keys(RAW_FIXTURES).map((id) => {
    const { sport, title, competition, date } = loadFixture(id).fixture;
    return { id, sport, title, competition, date };
  });
}

export function loadFixture(id: string): Store {
  const hit = cache.get(id);
  if (hit) return hit;

  const raw = RAW_FIXTURES[id];
  if (!raw) throw new Error(`Unknown fixture "${id}"`);
  const fixture = fixtureSchema.parse(raw);
  const store = createStore(fixture);
  cache.set(id, store);
  return store;
}

export function createStore(fixture: Fixture): Store {
  const people = new Map(fixture.participants.map((p) => [p.id, p]));
  const eventIndex = new Map(fixture.events.map((e: MatchEvent, i) => [e.id, i]));
  const [home, away] = fixture.sides;

  return {
    fixture,
    person: (id) => (id ? people.get(id) : undefined),
    sideName: (side) => (side === "home" ? home.name : side === "away" ? away.name : ""),
    opposite: (side) => (side === "home" ? "away" : "home"),
    indexOf: (eventId) => eventIndex.get(eventId) ?? -1,
  };
}
