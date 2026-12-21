import { countUpTo, eventsUpTo, pointsScore, type Fact, type MatchEvent, type SideId } from "@/stats-store";
import { fact, ordinal, type RuleContext, type SportRules } from "../types";
import { possessive, scoreLine, team, who } from "./shared";

/**
 * Basketball rules. Points come from the `points` on each made shot or free throw;
 * three-point attempts come from the running totals the fixture keeps on each made three.
 */
export const basketballRules: SportRules = (ctx) => {
  switch (ctx.event.type) {
    case "made_2":
    case "made_3":
    case "made_ft":
      return scoring(ctx);
    case "block":
      return block(ctx);
    case "steal":
      return steal(ctx);
    case "foul":
      return foul(ctx);
    case "tipoff":
      return tipoff(ctx);
    case "period_end":
      return periodEnd(ctx);
    case "full_time":
      return fullTime(ctx);
    default:
      return [];
  }
};

// ─── helpers ────────────────────────────────────────────────────────────────

const SCORING = ["made_2", "made_3", "made_ft"] as const;
const POINT_MILESTONES = [20, 25, 30, 35, 40, 45, 50];
const RUN_THRESHOLDS = [8, 12, 16, 20];

/** "Q4 0:53" → { period: 4, left: 53 } (seconds left in the period). */
function gameClock(clock: string): { period: number; left: number } | null {
  const m = clock.match(/^Q(\d) (\d+):(\d\d)$/);
  return m ? { period: Number(m[1]), left: Number(m[2]) * 60 + Number(m[3]) } : null;
}

/** "53 seconds" or "1:50". */
function timeLeft(seconds: number): string {
  return seconds < 60 ? `${seconds} seconds` : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Late in the 4th: when every possession is news. */
function isClutch(e: MatchEvent, withinSeconds: number): { left: number } | null {
  const c = gameClock(e.clock);
  return c && c.period >= 4 && c.left <= withinSeconds ? { left: c.left } : null;
}

const pointsFor = (ctx: RuleContext, playerId: string) =>
  eventsUpTo(ctx.store, ctx.i, { type: [...SCORING], playerId }).reduce((n, e) => n + Number(e.detail.points ?? 0), 0);

const leader = (s: Record<SideId, number>): SideId | null => (s.home > s.away ? "home" : s.away > s.home ? "away" : null);

/** How many times the lead has switched from one team to the other, up to `i`. */
function leadChanges(ctx: RuleContext): number {
  let changes = 0;
  let last: SideId | null = null;
  const s = { home: 0, away: 0 };
  for (const e of eventsUpTo(ctx.store, ctx.i, { type: [...SCORING] })) {
    if (e.side) s[e.side] += Number(e.detail.points ?? 0);
    const now = leader(s);
    if (now && last && now !== last) changes++;
    if (now) last = now;
  }
  return changes;
}

// ─── rules ──────────────────────────────────────────────────────────────────

function scoring(ctx: RuleContext): Fact[] {
  const { store, i, event } = ctx;
  const side = event.side;
  const pid = event.playerId;
  if (!side || !pid) return [];
  const other = store.opposite(side);
  const name = who(ctx, pid);
  const points = Number(event.detail.points ?? 0);
  const tags = [pid, side];
  const before = pointsScore(store, i - 1);
  const after = pointsScore(store, i);
  const facts: Fact[] = [];
  const clutch = isClutch(event, 120);
  const tookLead = leader(after) === side && leader(before) !== side;

  // Lead and ties.
  if (tookLead) {
    if (clutch) {
      facts.push(fact(ctx, { key: "go-ahead", text: `${name} gives ${team(ctx, side)} the lead with ${timeLeft(clutch.left)} left.`, interest: 0.95, tags }));
    } else {
      facts.push(fact(ctx, { key: "lead", text: `${team(ctx, side)} take the lead, ${after[side]}–${after[other]}.`, interest: 0.55, tags }));
    }
    const prevLeader = (() => {
      // Who led last before this basket (ignoring ties)?
      const s = { home: 0, away: 0 };
      let last: SideId | null = null;
      for (const e of eventsUpTo(store, i - 1, { type: [...SCORING] })) {
        if (e.side) s[e.side] += Number(e.detail.points ?? 0);
        last = leader(s) ?? last;
      }
      return last;
    })();
    if (prevLeader === other) {
      facts.push(fact(ctx, { key: "lead-changes", text: `The ${ordinal(leadChanges(ctx))} lead change of the game.`, interest: 0.45, tags: [side] }));
    }
  } else if (after.home === after.away) {
    facts.push(fact(ctx, { key: "tie", text: `${team(ctx, side)} tie it at ${after.home}.`, interest: clutch ? 0.85 : 0.5, tags }));
  } else if (clutch && Math.abs(after.home - after.away) <= 4) {
    const lead = leader(after)!;
    facts.push(fact(ctx, { key: "clutch", text: `${team(ctx, lead)} lead by ${Math.abs(after.home - after.away)} with ${timeLeft(clutch.left)} left.`, interest: 0.8, tags: [lead] }));
  }

  // One-possession game in the last minute: what the trailing team needs.
  const late = isClutch(event, 60);
  const margin = Math.abs(after.home - after.away);
  const trailing = after.home < after.away ? "home" : after.away < after.home ? "away" : null;
  if (late && trailing && margin <= 3) {
    const need = margin === 3 ? "need a three to tie" : margin === 2 ? "need a basket to tie" : "are one basket from the lead";
    facts.push(fact(ctx, { key: `possession-${after.home}-${after.away}`, kind: "milestone", text: `${team(ctx, trailing)} ${need}, with ${timeLeft(late.left)} left.`, interest: 0.85, tags: [trailing] }));
  }

  // Scoring run: points by this side since the other side last scored.
  const sinceOther = eventsUpTo(store, i, { type: [...SCORING] });
  const lastOther = sinceOther.findLastIndex((e) => e.side === other);
  const run = sinceOther.slice(lastOther + 1).reduce((n, e) => n + Number(e.detail.points ?? 0), 0);
  const crossed = RUN_THRESHOLDS.filter((th) => run - points < th && run >= th).at(-1);
  if (crossed) facts.push(fact(ctx, { key: "run", text: `${team(ctx, side)} are on a ${run}–0 run.`, interest: 0.65, tags: [side] }));

  // Drought: nobody had scored for a while (same period only).
  const prev = sinceOther.at(-2);
  if (prev && prev.clock.slice(0, 2) === event.clock.slice(0, 2) && event.t - prev.t >= 150) {
    const gap = event.t - prev.t;
    facts.push(fact(ctx, { key: "drought", text: `The first points by either team in ${timeLeft(gap)}.`, interest: 0.8, tags: [side] }));
  }

  // Player's points.
  const total = pointsFor(ctx, pid);
  const milestone = POINT_MILESTONES.filter((m) => total - points < m && total >= m).at(-1);
  if (milestone) facts.push(fact(ctx, { key: "points", text: `${name} has ${total} points.`, interest: total >= 30 ? 0.7 : 0.55, tags }));

  // Three-point shooting.
  if (event.type === "made_3") {
    const made = Number(event.detail.threesMade);
    const att = Number(event.detail.threesAttempted);
    if (made >= 3) {
      facts.push(fact(ctx, { key: "threes", text: `${name} is ${made} of ${att} from three.`, interest: made >= 4 && made / att >= 0.6 ? 0.7 : 0.5, tags }));
    }
  }

  // Free throws: only worth a card when they matter.
  if (event.type === "made_ft" && clutch) {
    facts.push(fact(ctx, { key: "ft", text: `${name} makes ${event.detail.made} of ${event.detail.attempted} at the line.`, interest: 0.6, tags }));
  }

  // Playmaking.
  if (event.otherPlayerId) {
    const assists = countUpTo(store, i, { type: ["made_2", "made_3"], where: (e) => e.otherPlayerId === event.otherPlayerId });
    if (assists >= 7) facts.push(fact(ctx, { key: "assists", text: `${who(ctx, event.otherPlayerId)} has ${assists} assists.`, interest: 0.45, tags: [event.otherPlayerId, side] }));
  }

  return facts;
}

function block(ctx: RuleContext): Fact[] {
  const { store, i, event } = ctx;
  const pid = event.playerId;
  if (!pid || !event.side) return [];
  const tags = [pid, event.side, ...(event.otherPlayerId ? [event.otherPlayerId] : [])];
  const s = pointsScore(store, i);
  const clutch = isClutch(event, 180);
  const facts: Fact[] = [];
  if (clutch && Math.abs(s.home - s.away) <= 3) {
    const state = s.home === s.away ? `tied at ${s.home}` : `at ${Math.max(s.home, s.away)}–${Math.min(s.home, s.away)}`;
    facts.push(fact(ctx, { key: "block", text: `Block by ${who(ctx, pid)} on ${who(ctx, event.otherPlayerId)}, with the score ${state} and ${timeLeft(clutch.left)} left.`, interest: 0.9, tags }));
  } else {
    facts.push(fact(ctx, { key: "block", text: `${who(ctx, pid)} blocks ${who(ctx, event.otherPlayerId)}.`, interest: 0.45, tags }));
  }
  const n = countUpTo(store, i, { type: "block", playerId: pid });
  if (n >= 2) facts.push(fact(ctx, { key: "block-count", text: `${possessive(who(ctx, pid))} ${ordinal(n)} block of the game.`, interest: 0.4, tags: [pid] }));
  return facts;
}

function steal(ctx: RuleContext): Fact[] {
  const { event } = ctx;
  if (!event.playerId || !event.side) return [];
  const clutch = isClutch(event, 180);
  return [
    fact(ctx, {
      key: "steal",
      text: `${who(ctx, event.playerId)} steals it from ${who(ctx, event.otherPlayerId)}.`,
      interest: clutch ? 0.65 : 0.35,
      tags: [event.playerId, event.side],
    }),
  ];
}

function foul(ctx: RuleContext): Fact[] {
  const { event } = ctx;
  const pid = event.playerId;
  const personal = Number(event.detail.personal);
  if (!pid) return [];
  if (personal >= 5) {
    return [fact(ctx, { key: `foul-trouble-${pid}`, kind: "milestone", text: `${who(ctx, pid)} has 5 fouls, one away from fouling out.`, interest: 0.6, tags: [pid] })];
  }
  return [fact(ctx, { key: "foul", text: `${who(ctx, pid)} picks up a 4th foul.`, interest: 0.4, tags: [pid] })];
}

function tipoff(ctx: RuleContext): Fact[] {
  const period = Number(ctx.event.detail.period);
  if (period <= 1) return [];
  const s = pointsScore(ctx.store, ctx.i);
  const lead = leader(s);
  const state = lead ? `${team(ctx, lead)} lead ${Math.max(s.home, s.away)}–${Math.min(s.home, s.away)}.` : `Tied at ${s.home}.`;
  const label = period === 3 ? "Second half under way" : `Q${period} under way`;
  return [fact(ctx, { key: "tipoff", text: `${label}: ${state}`, interest: 0.35, tags: [] })];
}

function periodEnd(ctx: RuleContext): Fact[] {
  const period = Number(ctx.event.detail.period);
  if (period >= 4) return []; // full time covers it
  const s = pointsScore(ctx.store, ctx.i);
  const label = period === 2 ? "Half-time" : `End of Q${period}`;
  return [fact(ctx, { key: "score", text: `${label}: ${scoreLine(ctx, s)}.`, interest: 0.55, tags: ["home", "away"] })];
}

function fullTime(ctx: RuleContext): Fact[] {
  const s = pointsScore(ctx.store, ctx.i);
  const w = leader(s);
  if (!w) return [];
  const facts = [fact(ctx, { key: "result", text: `${team(ctx, w)} win ${s[w]}–${s[ctx.store.opposite(w)]}.`, interest: 1, tags: [w] })];

  const top = ctx.store.fixture.participants
    .map((p) => ({ p, pts: pointsFor(ctx, p.id) }))
    .sort((a, b) => b.pts - a.pts)[0];
  if (top) facts.push(fact(ctx, { key: "top-scorer", text: `${top.p.shortName} led all scorers with ${top.pts} points.`, interest: 0.6, tags: [top.p.id] }));
  return facts;
}
