import { extractNumbers, type Fact, type MatchEvent, type Store } from "@/stats-store";

/** Everything a rule may look at: the store and the position in the match. Read-only. */
export type RuleContext = {
  store: Store;
  /** Index of the event that just happened. Queries use it as "as of". */
  i: number;
  event: MatchEvent;
};

/** A sport's rules: given the event that just happened, propose facts. */
export type SportRules = (ctx: RuleContext) => Fact[];

type FactInput = {
  /** Unique within the match. Milestones reuse keys so the ranker can drop repeats. */
  key: string;
  text: string;
  interest: number;
  tags: string[];
  kind?: Fact["kind"];
};

/** Builds a Fact from a rule's output. `numbers` always come from the text itself. */
export function fact(ctx: RuleContext, input: FactInput): Fact {
  return {
    id: input.kind === "milestone" ? `ms:${input.key}` : `${ctx.event.id}:${input.key}`,
    text: input.text,
    numbers: extractNumbers(input.text),
    source: ctx.store.fixture.source,
    kind: input.kind ?? "fact",
    interest: input.interest,
    tags: input.tags,
    t: ctx.event.t,
    eventId: ctx.event.id,
  };
}

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}
