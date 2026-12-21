import type { Fact, Sport, Store } from "@/stats-store";
import { matchingNotes, pregameNotes } from "./notes";
import { basketballRules } from "./rules/basketball";
import { footballRules } from "./rules/football";
import { ufcRules } from "./rules/ufc";
import type { SportRules } from "./types";

export { ordinal } from "./types";

const RULES: Record<Sport, SportRules> = {
  football: footballRules,
  basketball: basketballRules,
  ufc: ufcRules,
};

/**
 * Facts proposed by the event at index `i`: sport rules, then any curated notes that match.
 * The first event of a match also brings in the pre-match storylines.
 */
export function factsForEvent(store: Store, i: number): Fact[] {
  const event = store.fixture.events[i];
  if (!event) return [];
  const ctx = { store, i, event };
  const facts = [...RULES[store.fixture.sport](ctx), ...matchingNotes(ctx)];
  if (i === 0) facts.push(...pregameNotes(store));
  return facts;
}

export { pregameNotes };
export { watchAt, type Watch, type WatchList } from "./watch";
