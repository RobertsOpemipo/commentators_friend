import { countUpTo, extractNumbers, type Fact, type StoryNote, type Store } from "@/stats-store";
import type { RuleContext } from "./types";

/** Hand-curated notes whose `when` matches the event that just happened. Any sport. */
export function matchingNotes(ctx: RuleContext): Fact[] {
  const { store, i, event } = ctx;
  return store.fixture.notes
    .filter(({ when }) => {
      if (!when || when.type !== event.type) return false;
      if (when.playerId && when.playerId !== event.playerId) return false;
      if (when.side && when.side !== event.side) return false;
      if (when.nthForPlayer !== undefined) {
        const n = countUpTo(store, i, { type: event.type, playerId: event.playerId });
        if (n !== when.nthForPlayer) return false;
      }
      return true;
    })
    .map((note) => noteFact(store, note, event.t, event.id));
}

/** Notes without a `when`: storylines for the spotting board and the opening whistle. */
export function pregameNotes(store: Store): Fact[] {
  return store.fixture.notes.filter((n) => !n.when).map((note) => noteFact(store, note, 0));
}

function noteFact(store: Store, note: StoryNote, t: number, eventId?: string): Fact {
  return {
    id: `note:${note.id}`,
    text: note.text,
    numbers: extractNumbers(note.text),
    source: store.fixture.source,
    kind: "fact",
    interest: note.interest,
    tags: note.tags,
    t,
    eventId,
  };
}
