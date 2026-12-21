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
      return store.fixture.sport === "basketball" ? `End of Q${e.detail.period}` : "End of period";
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
    // Basketball
    case "tipoff":
      return Number(e.detail.period) === 1 ? "Tip-off" : `Start of Q${e.detail.period}`;
    case "made_2":
      return `2 · ${who}`;
    case "made_3":
      return `3 · ${who}`;
    case "made_ft":
      return `FT ${e.detail.made}/${e.detail.attempted} · ${who}`;
    case "block":
      return `Block · ${who}`;
    case "steal":
      return `Steal · ${who}`;
    case "foul":
      return `Foul ${e.detail.personal} · ${who}`;
    case "timeout":
      return `Timeout · ${team}`;
    // UFC
    case "round_start":
      return `Round ${e.detail.round}`;
    case "round_end":
      return `End of round ${e.detail.round}`;
    case "knockdown":
      return `Knockdown · ${who}`;
    case "takedown":
      return `Takedown · ${who}`;
    case "submission_attempt":
      return `Submission attempt · ${who}`;
    case "finish":
      return `${who} wins · ${e.detail.method}`;
    case "decision":
      return `${who} wins · decision`;
    default:
      return e.type.replace(/_/g, " ");
  }
}
