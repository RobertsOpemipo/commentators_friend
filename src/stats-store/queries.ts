import type { EventType, MatchEvent, SideId, Sport } from "./types";

/**
 * Pure queries over a fixture's events, "as of" an event index (inclusive).
 * Fixtures hold at most a few hundred events, so a scan is well under a millisecond;
 * no indexes needed yet.
 */

type HasEvents = { fixture: { events: MatchEvent[] } };
type HasFixture = { fixture: { sport: Sport; events: MatchEvent[] } };

export type EventFilter = {
  type?: EventType | EventType[];
  playerId?: string;
  side?: SideId;
  where?: (e: MatchEvent) => boolean;
};

function matches(e: MatchEvent, f: EventFilter): boolean {
  if (f.type && !(Array.isArray(f.type) ? f.type.includes(e.type) : e.type === f.type)) return false;
  if (f.playerId && e.playerId !== f.playerId) return false;
  if (f.side && e.side !== f.side) return false;
  if (f.where && !f.where(e)) return false;
  return true;
}

/** Events up to and including `upto` that match the filter. */
export function eventsUpTo(store: HasEvents, upto: number, filter: EventFilter = {}): MatchEvent[] {
  return store.fixture.events.slice(0, upto + 1).filter((e) => matches(e, filter));
}

export function countUpTo(store: HasEvents, upto: number, filter: EventFilter = {}): number {
  return eventsUpTo(store, upto, filter).length;
}

export type Score = Record<SideId, number>;

/** Football score (goals) as of `upto`. */
export function goalsScore(store: HasEvents, upto: number): Score {
  const score: Score = { home: 0, away: 0 };
  for (const e of eventsUpTo(store, upto, { type: "goal" })) if (e.side) score[e.side]++;
  return score;
}

/** Basketball points as of `upto`: every made shot and free throw carries its `points`. */
export function pointsScore(store: HasEvents, upto: number): Score {
  const score: Score = { home: 0, away: 0 };
  for (const e of eventsUpTo(store, upto, { type: ["made_2", "made_3", "made_ft"] })) {
    if (e.side && typeof e.detail.points === "number") score[e.side] += e.detail.points;
  }
  return score;
}

/** What the scoreboard shows for each sport. UFC has no score, so it counts knockdowns. */
export function sportScore(store: HasFixture, upto: number): Score & { label?: string } {
  switch (store.fixture.sport) {
    case "football":
      return goalsScore(store, upto);
    case "basketball":
      return pointsScore(store, upto);
    case "ufc": {
      const kd: Score = { home: 0, away: 0 };
      for (const e of eventsUpTo(store, upto, { type: "knockdown" })) if (e.side) kd[e.side]++;
      return { ...kd, label: "KD" };
    }
  }
}

export type Shootout = Score & { kicks: Record<SideId, number> };

export function shootoutScore(store: HasEvents, upto: number): Shootout {
  const s: Shootout = { home: 0, away: 0, kicks: { home: 0, away: 0 } };
  for (const e of eventsUpTo(store, upto, { type: "shootout_kick" })) {
    if (!e.side) continue;
    s.kicks[e.side]++;
    if (e.detail.scored === true) s[e.side]++;
  }
  return s;
}

/**
 * The shootout winner, or null while it can still go either way.
 * Best of 5 kicks each, then sudden death in pairs.
 */
export function shootoutDecided(s: Shootout): SideId | null {
  for (const side of ["home", "away"] as const) {
    const other = side === "home" ? "away" : "home";
    const inFirstFive = s.kicks.home <= 5 && s.kicks.away <= 5;
    // The other side can't catch up even by scoring all its remaining kicks.
    if (inFirstFive && s[side] > s[other] + (5 - s.kicks[other])) return side;
    // Sudden death: a completed pair with different outcomes.
    if (s.kicks.home === s.kicks.away && s.kicks.home >= 5 && s[side] > s[other]) return side;
  }
  return null;
}

/** Would scoring its next kick win the shootout for `side`? */
export function winsWithNextKick(s: Shootout, side: SideId): boolean {
  const next: Shootout = { ...s, [side]: s[side] + 1, kicks: { ...s.kicks, [side]: s.kicks[side] + 1 } };
  return shootoutDecided(next) === side;
}

/** Whole minutes from the broadcast clock, e.g. "90+5'" → 95, "23'" → 23. */
export function clockMinute(clock: string): number | null {
  const m = clock.match(/^(\d+)(?:\+(\d+))?'$/);
  if (!m) return null;
  return Number(m[1]) + (m[2] ? Number(m[2]) : 0);
}

/** One point of the momentum chart: home minus away, as of event `t`. */
export type MomentumPoint = { t: number; clock: string; value: number };
export type Momentum = { label: string; points: MomentumPoint[] };

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Who is on top, over the whole match, as home minus away:
 * football: expected goals (from goals and big chances that carry an xG value);
 * basketball: the score margin; UFC: significant strikes landed (round totals, so it steps).
 * Starts with a 0 at the first event.
 */
export function momentumSeries(store: HasFixture): Momentum {
  const { sport, events } = store.fixture;
  const points: MomentumPoint[] = events.length ? [{ t: events[0].t, clock: events[0].clock, value: 0 }] : [];
  let home = 0;
  let away = 0;
  const push = (t: number, clock: string) => points.push({ t, clock, value: round2(home - away) });

  for (const e of events) {
    if (sport === "football" && typeof e.detail.xg === "number" && e.side) {
      if (e.side === "home") home += e.detail.xg;
      else away += e.detail.xg;
      push(e.t, e.clock);
    } else if (sport === "basketball" && (e.type === "made_2" || e.type === "made_3" || e.type === "made_ft") && e.side) {
      if (e.side === "home") home += Number(e.detail.points ?? 0);
      else away += Number(e.detail.points ?? 0);
      push(e.t, e.clock);
    } else if (sport === "ufc" && (e.type === "round_end" || e.type === "finish" || e.type === "decision")) {
      home += Number(e.detail.homeSigLanded ?? 0);
      away += Number(e.detail.awaySigLanded ?? 0);
      push(e.t, e.clock);
    }
  }
  const label = { football: "Expected goals (xG) difference", basketball: "Score margin", ufc: "Significant strikes difference" }[sport];
  return { label, points };
}
