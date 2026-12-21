import { countUpTo, eventsUpTo, type Fact, type MatchEvent, type SideId } from "@/stats-store";
import { fact, ordinal, type RuleContext, type SportRules } from "../types";
import { possessive, who } from "./shared";

/**
 * UFC rules. Strike and takedown numbers come from the round totals on each round_end
 * (and on the finish, for the last, partial round).
 */
export const ufcRules: SportRules = (ctx) => {
  switch (ctx.event.type) {
    case "round_start":
      return roundStart(ctx);
    case "knockdown":
      return knockdown(ctx);
    case "round_end":
      return roundEnd(ctx);
    case "finish":
    case "decision":
      return result(ctx);
    default:
      return [];
  }
};

// ─── helpers ────────────────────────────────────────────────────────────────

const fighter = (ctx: RuleContext, side: SideId) => ctx.store.fixture.participants.find((p) => p.side === side)!;
const num = (e: MatchEvent, key: string) => Number(e.detail[key] ?? 0);

/** Sum a round stat over every round summary up to `i` (round ends, plus the finish). */
function total(ctx: RuleContext, key: string): number {
  return eventsUpTo(ctx.store, ctx.i, { type: ["round_end", "finish", "decision"] }).reduce((n, e) => n + num(e, key), 0);
}

// ─── rules ──────────────────────────────────────────────────────────────────

function roundStart(ctx: RuleContext): Fact[] {
  const round = num(ctx.event, "round");
  if (round <= 1) return [];
  const [home, away] = [fighter(ctx, "home"), fighter(ctx, "away")];
  const [h, a] = [total(ctx, "homeSigLanded"), total(ctx, "awaySigLanded")];
  const [first, second, f, s] = a >= h ? [away, home, a, h] : [home, away, h, a];
  return [
    fact(ctx, {
      key: "round-start",
      text: `Round ${round}. Significant strikes so far: ${first.shortName} ${f}, ${second.shortName} ${s}.`,
      interest: 0.5,
      tags: [first.id, second.id],
    }),
  ];
}

function knockdown(ctx: RuleContext): Fact[] {
  const { event, store, i } = ctx;
  const pid = event.playerId;
  if (!pid) return [];
  const tags = [pid, ...(event.otherPlayerId ? [event.otherPlayerId] : [])];
  const facts = [fact(ctx, { key: "kd", text: `Knockdown! ${who(ctx, pid)} drops ${who(ctx, event.otherPlayerId)}.`, interest: 0.9, tags })];
  const n = countUpTo(store, i, { type: "knockdown", playerId: pid });
  if (n >= 2) facts.push(fact(ctx, { key: `kd-count-${pid}-${n}`, kind: "milestone", text: `${possessive(who(ctx, pid))} ${ordinal(n)} knockdown of the fight.`, interest: 0.75, tags }));
  return facts;
}

function roundEnd(ctx: RuleContext): Fact[] {
  const e = ctx.event;
  const round = num(e, "round");
  const facts: Fact[] = [];
  const sides: SideId[] = num(e, "awaySigLanded") >= num(e, "homeSigLanded") ? ["away", "home"] : ["home", "away"];
  const [w, l] = sides.map((s) => fighter(ctx, s));
  const [ws, ls] = sides;
  facts.push(
    fact(ctx, {
      key: "strikes",
      text: `Round ${round}: ${w.shortName} landed ${num(e, `${ws}SigLanded`)} of ${num(e, `${ws}SigAttempted`)} significant strikes, ${l.shortName} ${num(e, `${ls}SigLanded`)} of ${num(e, `${ls}SigAttempted`)}.`,
      interest: 0.65,
      tags: [w.id, l.id],
    }),
  );
  for (const side of ["home", "away"] as const) {
    const f = fighter(ctx, side);
    const kd = num(e, `${side}Kd`);
    if (kd >= 2) facts.push(fact(ctx, { key: `kd-${side}`, text: `${f.shortName} scored ${kd} knockdowns in round ${round}.`, interest: 0.7, tags: [f.id] }));
    const [tl, ta] = [num(e, `${side}TdLanded`), num(e, `${side}TdAttempted`)];
    if (ta > 0) facts.push(fact(ctx, { key: `td-${side}`, text: `${f.shortName} landed ${tl} of ${ta} takedowns in round ${round}.`, interest: tl === 0 ? 0.45 : 0.55, tags: [f.id] }));
  }
  return facts;
}

function result(ctx: RuleContext): Fact[] {
  const e = ctx.event;
  const pid = e.playerId;
  const side = e.side;
  if (!pid || !side) return [];
  const loserSide = ctx.store.opposite(side);
  const [w, l] = [fighter(ctx, side), fighter(ctx, loserSide)];
  const facts: Fact[] = [];

  if (e.type === "finish") {
    const how = typeof e.detail.how === "string" ? ` (${e.detail.how.toLowerCase()})` : "";
    facts.push(fact(ctx, { key: "result", text: `${w.shortName} wins by ${String(e.detail.method)}${how} at ${String(e.detail.time)} of round ${num(e, "round")}.`, interest: 1, tags: [w.id] }));
    const elapsed = num(e, "elapsed");
    facts.push(fact(ctx, { key: "duration", text: `The fight lasted ${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}.`, interest: 0.4, tags: [] }));
  } else {
    facts.push(fact(ctx, { key: "result", text: `${w.shortName} wins by decision.`, interest: 1, tags: [w.id] }));
  }

  const [ws, ls] = [total(ctx, `${side}SigLanded`), total(ctx, `${loserSide}SigLanded`)];
  if (ws > ls) facts.push(fact(ctx, { key: "strike-total", text: `${w.shortName} out-landed ${l.shortName} ${ws}–${ls} in significant strikes.`, interest: 0.75, tags: [w.id, l.id] }));
  const kds = countUpTo(ctx.store, ctx.i, { type: "knockdown", playerId: w.id });
  if (kds >= 2) facts.push(fact(ctx, { key: "kd-total", text: `${w.shortName} scored ${kds} knockdowns.`, interest: 0.6, tags: [w.id] }));
  return facts;
}
