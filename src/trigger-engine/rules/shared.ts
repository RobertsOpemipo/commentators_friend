import type { SideId } from "@/stats-store";
import type { RuleContext } from "../types";

/** Helpers every sport's rules use. */
export const who = (ctx: RuleContext, id: string | undefined) => ctx.store.person(id)?.shortName ?? "";
export const team = (ctx: RuleContext, side: SideId | undefined) => ctx.store.sideName(side);
/** "Curry's", "Speights'". */
export const possessive = (name: string) => (name.endsWith("s") ? `${name}'` : `${name}'s`);
export const scoreLine = (ctx: RuleContext, s: Record<SideId, number>) =>
  `${team(ctx, "home")} ${s.home}–${s.away} ${team(ctx, "away")}`;
