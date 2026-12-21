import type { Participant, SideId, StoryNote } from "./types";
import type { Store } from "./index";

export type BoardSide = {
  id: SideId;
  name: string;
  shortName: string;
  starters: Participant[];
  bench: Participant[];
};

export type Board = {
  sides: [BoardSide, BoardSide];
  /** Pre-match storylines: curated notes with no trigger. */
  storylines: StoryNote[];
};

const keeper = (p: Participant) => (p.position === "Goalkeeper" ? 0 : 1);
/** Goalkeeper first (where there is one), then by shirt number. */
const byNumber = (a: Participant, b: Participant) =>
  keeper(a) - keeper(b) || (a.number ?? 999) - (b.number ?? 999) || a.name.localeCompare(b.name);

/** The spotting board for a match: who is playing on each side, and the stories going in. */
export function spottingBoard(store: Store): Board {
  const { sides, participants, notes } = store.fixture;
  const side = (s: (typeof sides)[number]): BoardSide => {
    const mine = participants.filter((p) => p.side === s.id);
    return {
      id: s.id,
      name: s.name,
      shortName: s.shortName,
      starters: mine.filter((p) => p.starter).sort(byNumber),
      bench: mine.filter((p) => !p.starter).sort(byNumber),
    };
  };
  return { sides: [side(sides[0]), side(sides[1])], storylines: notes.filter((n) => !n.when) };
}

const FIGURE_LABEL: Record<string, string> = {
  wcGoals: "World Cup goals",
  wcApps: "World Cup games",
  tournamentGoals: "Goals this tournament",
  finalGoals: "Goals in finals",
  reach: "Reach, inches",
  age: "Age",
};

/** Pre-match figures as label/value pairs, in a stable order. */
export function figures(p: Participant): { label: string; value: number }[] {
  return Object.entries(p.before).map(([k, value]) => ({ label: FIGURE_LABEL[k] ?? k, value }));
}
