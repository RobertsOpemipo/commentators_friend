export type {
  EventType,
  Fixture,
  FixtureInput,
  MatchEvent,
  Participant,
  SideId,
  Sport,
  StoryNote,
} from "./schema";

/** What the console shows. One shape for every sport. */
export type Fact = {
  id: string;
  /** Template text. Always valid on its own, with no LLM involved. */
  text: string;
  /** Every number that appears in `text`, in order. The phraser guard checks against this. */
  numbers: number[];
  /** Where the numbers came from, e.g. "Wikipedia: 2022 FIFA World Cup final". */
  source: string;
  /** "fact" reacts to an event; "milestone" warns about one that may happen soon. */
  kind: "fact" | "milestone";
  /** 0–1 base interest, before the ranker adjusts it. */
  interest: number;
  /** Participant and side ids, for dedupe and mic-topic matching. */
  tags: string[];
  /** Replay time the fact became relevant. */
  t: number;
  /** The event that triggered it, if any. */
  eventId?: string;
};

/** Pull every number out of a template string: "3rd" → 3, "1966" → 1966, "2.5" → 2.5. */
export function extractNumbers(text: string): number[] {
  return [...text.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
}
