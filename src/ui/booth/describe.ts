import type { MatchEvent, Store } from "@/stats-store";

/** One-line label for the timeline, e.g. "Goal · Messi (pen)". */
export function describeEvent(store: Store, e: MatchEvent): string {
  const who = store.person(e.playerId)?.shortName ?? "";
  const other = store.person(e.otherPlayerId)?.shortName ?? "";
  const team = e.side ? store.fixture.sides.find((s) => s.id === e.side)?.shortName ?? "" : "";
  switch (e.type) {
    case "kickoff":
      return e.detail.period === 5 ? "Penalty shootout" : "Kick-off";
    case "period_end":
      return "End of period";
    case "full_time":
      return "Full time";
    case "goal":
      return `Goal · ${who}${e.detail.penalty ? " (pen)" : ""}`;
    case "penalty_awarded":
      return `Penalty to ${team}`;
    case "penalty_missed":
      return `Penalty missed · ${who}`;
    case "yellow":
      return `Yellow · ${who}`;
    case "red":
      return `Red · ${who}`;
    case "sub":
      return `Sub · ${who} for ${other}`;
    case "big_chance":
      return `Chance · ${who}`;
    case "save":
      return `Save · denies ${who}`;
    case "shootout_kick":
      return `${e.detail.scored ? "Scores" : "Misses"} · ${who}`;
    default:
      return e.type.replace(/_/g, " ");
  }
}
