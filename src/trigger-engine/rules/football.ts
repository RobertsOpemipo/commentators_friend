import {
  clockMinute,
  countUpTo,
  eventsUpTo,
  goalsScore,
  shootoutDecided,
  shootoutScore,
  winsWithNextKick,
  type Fact,
  type SideId,
} from "@/stats-store";
import { fact, ordinal, type RuleContext, type SportRules } from "../types";

/**
 * Football rules. Every number in every text is computed from the store as of event `i`,
 * or comes from a participant's curated `before` figures.
 */
export const footballRules: SportRules = (ctx) => {
  switch (ctx.event.type) {
    case "goal":
      return [...goal(ctx), ...goldenBootRace(ctx), ...hatTrickWatch(ctx)];
    case "penalty_awarded":
      return penaltyAwarded(ctx);
    case "yellow":
    case "red":
      return booking(ctx);
    case "sub":
      return substitution(ctx);
    case "big_chance":
    case "save":
      return chance(ctx);
    case "kickoff":
      return kickoff(ctx);
    case "period_end":
      return periodEnd(ctx);
    case "shootout_kick":
      return shootoutKick(ctx);
    case "full_time":
      return fullTime(ctx);
    default:
      return [];
  }
};

// ─── helpers ────────────────────────────────────────────────────────────────

const who = (ctx: RuleContext, id: string | undefined) => ctx.store.person(id)?.shortName ?? "";
const team = (ctx: RuleContext, side: SideId | undefined) => ctx.store.sideName(side);
const scoreLine = (ctx: RuleContext, s: Record<SideId, number>) =>
  `${team(ctx, "home")} ${s.home}–${s.away} ${team(ctx, "away")}`;

function goalkeeper(ctx: RuleContext, side: SideId) {
  return ctx.store.fixture.participants.find((p) => p.side === side && p.starter && p.position === "Goalkeeper");
}

/** Largest deficit `side` has faced up to event `i`. */
function maxDeficit(ctx: RuleContext, side: SideId): number {
  const other = ctx.store.opposite(side);
  const s = { home: 0, away: 0 };
  let worst = 0;
  for (const e of eventsUpTo(ctx.store, ctx.i, { type: "goal" })) {
    if (e.side) s[e.side]++;
    worst = Math.max(worst, s[other] - s[side]);
  }
  return worst;
}

// ─── rules ──────────────────────────────────────────────────────────────────

function goal(ctx: RuleContext): Fact[] {
  const { store, i, event } = ctx;
  const side = event.side;
  const pid = event.playerId;
  if (!side || !pid) return [];
  const other = store.opposite(side);
  const name = who(ctx, pid);
  const tags = [pid, side];
  const before = goalsScore(store, i - 1);
  const after = goalsScore(store, i);
  const facts: Fact[] = [];

  // Score state.
  const [mine, theirs] = [after[side], after[other]];
  if (mine > theirs && before[side] === before[other]) {
    facts.push(fact(ctx, { key: "score", text: `${team(ctx, side)} lead ${mine}–${theirs}.`, interest: 0.7, tags }));
  } else if (mine > theirs) {
    facts.push(fact(ctx, { key: "score", text: `${team(ctx, side)} extend the lead to ${mine}–${theirs}.`, interest: 0.6, tags }));
  } else if (mine === theirs) {
    facts.push(fact(ctx, { key: "score", text: `${team(ctx, side)} level it at ${mine}–${theirs}.`, interest: 0.75, tags }));
    const deficit = maxDeficit(ctx, side);
    if (deficit >= 2) {
      facts.push(fact(ctx, { key: "comeback", text: `${team(ctx, side)} were ${deficit} goals down and are level.`, interest: 0.85, tags }));
    }
  } else {
    facts.push(fact(ctx, { key: "score", text: `${team(ctx, side)} pull one back: ${mine}–${theirs}.`, interest: 0.6, tags }));
  }

  // Player's goals in this match.
  const inMatch = countUpTo(store, i, { type: "goal", playerId: pid });
  if (inMatch === 2) facts.push(fact(ctx, { key: "brace", text: `${name} has 2 goals in this match.`, interest: 0.75, tags }));
  if (inMatch === 3) facts.push(fact(ctx, { key: "hat-trick", text: `Hat-trick for ${name}!`, interest: 0.95, tags }));

  // Running totals from curated pre-match figures.
  const before0 = store.person(pid)?.before ?? {};
  if (before0.tournamentGoals !== undefined) {
    const total = before0.tournamentGoals + inMatch;
    facts.push(fact(ctx, { key: "tournament-goals", text: `${name}'s ${ordinal(total)} goal of the tournament.`, interest: 0.6, tags }));
  }
  if (before0.wcGoals !== undefined) {
    const total = before0.wcGoals + inMatch;
    facts.push(fact(ctx, { key: "career-goals", text: `${name} now has ${total} World Cup goals.`, interest: 0.65, tags }));
  }

  // Penalties.
  if (event.detail.penalty === true) {
    const scored = countUpTo(store, i, { type: "goal", playerId: pid, where: (e) => e.detail.penalty === true });
    const missed = countUpTo(store, i, { type: "penalty_missed", playerId: pid });
    const taken = scored + missed;
    facts.push(
      taken > 1
        ? fact(ctx, { key: "penalty", text: `${name} scores from the spot again: ${scored} from ${taken} today.`, interest: 0.6, tags })
        : fact(ctx, { key: "penalty", text: `${name} scores from the spot.`, interest: 0.45, tags }),
    );
  } else if (typeof event.detail.xg === "number" && event.detail.xg < 0.15) {
    facts.push(fact(ctx, { key: "low-xg", text: `Scored from a chance worth just ${event.detail.xg} xG.`, interest: 0.5, tags }));
  }

  // Assist.
  if (event.otherPlayerId) {
    const assister = store.person(event.otherPlayerId);
    const text = assister?.starter === false ? `Substitute ${assister.shortName} sets it up.` : `${who(ctx, event.otherPlayerId)} with the assist.`;
    facts.push(fact(ctx, { key: "assist", text, interest: assister?.starter === false ? 0.55 : 0.35, tags: [event.otherPlayerId, side] }));
  }

  // Quick double: this side's previous goal was within 3 minutes.
  const sideGoals = eventsUpTo(store, i, { type: "goal", side });
  const prev = sideGoals.at(-2);
  const [m1, m2] = [prev && clockMinute(prev.clock), clockMinute(event.clock)];
  if (prev && m1 != null && m2 != null && m2 - m1 <= 3) {
    const window = m2 - m1 + 1;
    const text =
      prev.playerId === pid
        ? `${name} scores twice inside ${window} minutes.`
        : `${team(ctx, side)} score twice inside ${window} minutes.`;
    facts.push(fact(ctx, { key: "quick-double", text, interest: 0.8, tags }));
  }

  return facts;
}

function goldenBootRace(ctx: RuleContext): Fact[] {
  const { store, i } = ctx;
  const contenders = store.fixture.participants
    .filter((p) => p.before.tournamentGoals !== undefined)
    .map((p) => ({ p, goals: p.before.tournamentGoals + countUpTo(store, i, { type: "goal", playerId: p.id }) }))
    .sort((a, b) => b.goals - a.goals);
  if (contenders.length < 2 || !contenders.some((c) => c.p.id === ctx.event.playerId)) return [];
  const [a, b] = contenders;
  const text =
    a.goals === b.goals
      ? `Golden Boot race: ${a.p.shortName} and ${b.p.shortName} level on ${a.goals}.`
      : `Golden Boot race: ${a.p.shortName} ${a.goals}, ${b.p.shortName} ${b.goals}.`;
  return [fact(ctx, { key: `golden-boot-${ctx.event.id}`, kind: "milestone", text, interest: 0.75, tags: [a.p.id, b.p.id] })];
}

function hatTrickWatch(ctx: RuleContext): Fact[] {
  const pid = ctx.event.playerId;
  if (!pid || countUpTo(ctx.store, ctx.i, { type: "goal", playerId: pid }) !== 2) return [];
  return [
    fact(ctx, { key: `hat-trick-${pid}`, kind: "milestone", text: `Hat-trick watch: ${who(ctx, pid)} has 2 goals.`, interest: 0.7, tags: [pid] }),
  ];
}

function penaltyAwarded(ctx: RuleContext): Fact[] {
  const { store, i, event } = ctx;
  const side = event.side;
  if (!side) return [];
  const tags = [side, ...(event.playerId ? [event.playerId] : []), ...(event.otherPlayerId ? [event.otherPlayerId] : [])];
  const text =
    event.detail.handball === true
      ? `Penalty to ${team(ctx, side)} for a handball by ${who(ctx, event.otherPlayerId)}.`
      : `Penalty to ${team(ctx, side)}. ${who(ctx, event.playerId)} fouled by ${who(ctx, event.otherPlayerId)}.`;
  const facts = [fact(ctx, { key: "awarded", text, interest: 0.65, tags })];
  const n = countUpTo(store, i, { type: "penalty_awarded" });
  if (n > 1) facts.push(fact(ctx, { key: "count", text: `The ${ordinal(n)} penalty of the match.`, interest: 0.5, tags }));
  return facts;
}

function booking(ctx: RuleContext): Fact[] {
  const { store, i, event } = ctx;
  const pid = event.playerId;
  const side = event.side;
  if (!pid || !side) return [];
  const name = who(ctx, pid);
  const tags = [pid, side];

  if (event.type === "red") {
    return [fact(ctx, { key: "red", text: `Red card! ${team(ctx, side)} are down to 10.`, interest: 0.9, tags })];
  }

  const facts: Fact[] = [];
  if (event.clock === "Pens") {
    facts.push(fact(ctx, { key: "booked", text: `${name} is booked during the shootout.`, interest: 0.6, tags }));
  } else if (event.detail.offPitch === true) {
    facts.push(fact(ctx, { key: "booked", text: `${name} is booked on the bench after being substituted.`, interest: 0.55, tags }));
  } else {
    facts.push(fact(ctx, { key: "booked", text: `${name} is booked.`, interest: 0.4, tags }));
    facts.push(fact(ctx, { key: `second-yellow-${pid}`, kind: "milestone", text: `${name} is one yellow card from a red.`, interest: 0.4, tags }));
  }

  const forSide = countUpTo(store, i, { type: "yellow", side });
  if (forSide >= 2) facts.push(fact(ctx, { key: "side-count", text: `${forSide} bookings for ${team(ctx, side)}.`, interest: 0.35, tags: [side] }));
  const total = countUpTo(store, i, { type: "yellow" });
  if (total >= 5) facts.push(fact(ctx, { key: "match-count", text: `${total} yellow cards in this match.`, interest: 0.45, tags: [] }));
  return facts;
}

function substitution(ctx: RuleContext): Fact[] {
  const { store, i, event } = ctx;
  const side = event.side;
  if (!side || !event.playerId || !event.otherPlayerId) return [];
  const tags = [event.playerId, event.otherPlayerId, side];
  const facts: Fact[] = [];

  if (event.detail.reason === "Injury") {
    facts.push(fact(ctx, { key: "sub", text: `${who(ctx, event.otherPlayerId)} goes off injured. ${who(ctx, event.playerId)} comes on.`, interest: 0.55, tags }));
  } else {
    facts.push(fact(ctx, { key: "sub", text: `${who(ctx, event.playerId)} replaces ${who(ctx, event.otherPlayerId)}.`, interest: 0.35, tags }));
  }

  const minute = clockMinute(event.clock);
  if (minute !== null && minute <= 45) {
    const early = eventsUpTo(store, i, { type: "sub", side }).filter((e) => (clockMinute(e.clock) ?? 99) <= 45).length;
    const text = early === 1 ? `${team(ctx, side)} make a change before half-time.` : `${team(ctx, side)} make ${early} changes before half-time.`;
    facts.push(fact(ctx, { key: "early-sub", text, interest: 0.6, tags: [side] }));
  }

  const n = countUpTo(store, i, { type: "sub", side });
  facts.push(fact(ctx, { key: "sub-count", text: `${team(ctx, side)}'s ${ordinal(n)} substitution.`, interest: 0.25, tags: [side] }));
  return facts;
}

function chance(ctx: RuleContext): Fact[] {
  const { event, store } = ctx;
  const side = event.side;
  const pid = event.playerId;
  if (!side || !pid) return [];
  const xg = typeof event.detail.xg === "number" ? event.detail.xg : undefined;
  const tags = [pid, side];
  const facts: Fact[] = [];

  if (event.type === "save") {
    const keeper = goalkeeper(ctx, store.opposite(side));
    const big = event.importance === 3;
    facts.push(
      fact(ctx, {
        key: "save",
        text: `${big ? "Huge save" : "Save"} by ${keeper?.shortName ?? "the keeper"} to deny ${who(ctx, pid)}.`,
        interest: big ? 0.85 : 0.6,
        tags: keeper ? [...tags, keeper.id] : tags,
      }),
    );
  } else {
    const by = event.otherPlayerId ? `, set up by ${who(ctx, event.otherPlayerId)}` : "";
    facts.push(fact(ctx, { key: "chance", text: `Big chance for ${who(ctx, pid)}${by}.`, interest: 0.55, tags }));
  }
  if (xg !== undefined) facts.push(fact(ctx, { key: "xg", text: `That chance was worth ${xg} xG.`, interest: 0.4, tags }));
  return facts;
}

function kickoff(ctx: RuleContext): Fact[] {
  const period = ctx.event.detail.period;
  if (period === 3) return [fact(ctx, { key: "et", text: "Extra time begins.", interest: 0.35, tags: [] })];
  if (period === 5) return [fact(ctx, { key: "pens", text: "It goes to a penalty shootout.", interest: 0.6, tags: [] })];
  return [];
}

function periodEnd(ctx: RuleContext): Fact[] {
  const s = goalsScore(ctx.store, ctx.i);
  const period = ctx.event.detail.period;
  const label = period === 1 ? "Half-time" : period === 2 ? "End of 90 minutes" : period === 3 ? "Half-time in extra time" : "End of extra time";
  const facts = [fact(ctx, { key: "score", text: `${label}: ${scoreLine(ctx, s)}.`, interest: 0.55, tags: ["home", "away"] })];
  if (s.home === s.away && (period === 2 || period === 4)) {
    const next = period === 2 ? "extra time" : "penalties";
    facts.push(fact(ctx, { key: "next", text: `Level at ${s.home}–${s.away}, so we go to ${next}.`, interest: 0.6, tags: [] }));
  }
  return facts;
}

function shootoutKick(ctx: RuleContext): Fact[] {
  const { store, i, event } = ctx;
  const side = event.side;
  const pid = event.playerId;
  if (!side || !pid) return [];
  const name = who(ctx, pid);
  const s = shootoutScore(store, i);
  const tags = [pid, side];
  const facts: Fact[] = [];

  if (event.detail.scored === true) {
    facts.push(fact(ctx, { key: "kick", text: `${name} scores. Shootout: ${scoreLine(ctx, s)}.`, interest: 0.7, tags }));
  } else if (event.detail.outcome === "Saved") {
    const keeper = goalkeeper(ctx, store.opposite(side));
    facts.push(fact(ctx, { key: "kick", text: `${name}'s penalty is saved by ${keeper?.shortName ?? "the keeper"}!`, interest: 0.85, tags }));
  } else {
    facts.push(fact(ctx, { key: "kick", text: `${name} misses!`, interest: 0.85, tags }));
  }

  const winner = shootoutDecided(s);
  if (winner) {
    const [w, l] = [s[winner], s[store.opposite(winner)]];
    facts.push(fact(ctx, { key: "decided", text: `${team(ctx, winner)} win the shootout ${w}–${l}!`, interest: 1, tags: [winner] }));
    return facts;
  }

  // Who kicks next: the side with fewer kicks, or whoever kicked first if level.
  const first = eventsUpTo(store, i, { type: "shootout_kick" })[0]?.side ?? side;
  const next: SideId = s.kicks.home < s.kicks.away ? "home" : s.kicks.away < s.kicks.home ? "away" : first;
  const loseIfMiss = shootoutDecided({ ...s, kicks: { ...s.kicks, [next]: s.kicks[next] + 1 } }) === store.opposite(next);
  if (winsWithNextKick(s, next)) {
    facts.push(fact(ctx, { key: `shootout-win-${event.id}`, kind: "milestone", text: `${team(ctx, next)} are 1 kick from winning.`, interest: 0.9, tags: [next] }));
  } else if (loseIfMiss) {
    facts.push(fact(ctx, { key: `shootout-alive-${event.id}`, kind: "milestone", text: `${team(ctx, next)} must score to stay alive.`, interest: 0.85, tags: [next] }));
  }
  return facts;
}

function fullTime(ctx: RuleContext): Fact[] {
  const g = goalsScore(ctx.store, ctx.i);
  const pens = shootoutScore(ctx.store, ctx.i);
  const winner = shootoutDecided(pens);
  if (winner) {
    const [w, l] = [pens[winner], pens[ctx.store.opposite(winner)]];
    return [fact(ctx, { key: "result", text: `${team(ctx, winner)} win ${w}–${l} on penalties after a ${g.home}–${g.away} draw.`, interest: 1, tags: [winner] })];
  }
  if (g.home === g.away) return [fact(ctx, { key: "result", text: `It finishes ${scoreLine(ctx, g)}.`, interest: 0.9, tags: [] })];
  const w: SideId = g.home > g.away ? "home" : "away";
  return [fact(ctx, { key: "result", text: `${team(ctx, w)} win: ${scoreLine(ctx, g)}.`, interest: 1, tags: [w] })];
}
