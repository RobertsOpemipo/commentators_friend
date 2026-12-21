import { numbersIn } from "@/phraser/guard";
import type { Fact, Store } from "@/stats-store";

/** Lower case, no accents, no possessive 's, punctuation → spaces: "Mbappé's!" → "mbappe". */
export function normalise(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/['’]s\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Surnames that are also everyday words: only the full name counts for these. */
const EVERYDAY = new Set(["love", "green", "smith", "james", "ball", "young", "white", "may", "will"]);

/** Words that carry no meaning for matching a card's content. */
const STOP = new Set(
  "the a an and or of to in on at for with from by is are was were be been has have had his her their its this that these those it as but not no than then there here into out up down over just now still only after before off what who will would can could about more most very".split(" "),
);

type Aliases = { phrase: string; id: string }[];
const aliasCache = new WeakMap<Store, Aliases>();

/**
 * How a commentator might say each name: full name, short name, and a first or last name on its
 * own when no one else in the match shares it ("Martínez" alone is ambiguous in the 2022 final).
 */
export function aliasesFor(store: Store): Aliases {
  const hit = aliasCache.get(store);
  if (hit) return hit;
  const { participants, sides } = store.fixture;
  const count = new Map<string, number>();
  const parts = participants.map((p) => {
    const words = normalise(p.name).split(" ");
    const single = [...new Set([words[0], words.at(-1)!])].filter((w) => w.length >= 3 && !EVERYDAY.has(w));
    for (const w of single) count.set(w, (count.get(w) ?? 0) + 1);
    return { p, single };
  });
  const out: Aliases = [];
  const add = (phrase: string, id: string) => {
    if (phrase && !out.some((a) => a.phrase === phrase && a.id === id)) out.push({ phrase, id });
  };
  for (const { p, single } of parts) {
    add(normalise(p.name), p.id);
    const short = normalise(p.shortName);
    if (short.includes(" ") || !EVERYDAY.has(short)) add(short, p.id);
    for (const w of single) if (count.get(w) === 1) add(w, p.id);
  }
  for (const s of sides) add(normalise(s.name), s.id);
  aliasCache.set(store, out);
  return out;
}

/** Participant and side ids mentioned in a transcript. */
export function mentions(store: Store, transcript: string): string[] {
  const text = ` ${normalise(transcript)} `;
  const ids = new Set<string>();
  for (const a of aliasesFor(store)) if (text.includes(` ${a.phrase} `)) ids.add(a.id);
  return [...ids];
}

const BROAD = new Set(["home", "away"]);

/** Who a card is about: its players, or its side when it names no player. */
function subjects(fact: Pick<Fact, "tags">): string[] {
  const people = fact.tags.filter((t) => !BROAD.has(t));
  return people.length ? people : fact.tags;
}

/** Meaningful words of a card that aren't names, e.g. "hat", "trick", "penalty", "yellow". */
function contentWords(store: Store, text: string): string[] {
  const names = new Set(aliasesFor(store).flatMap((a) => a.phrase.split(" ")));
  return [...new Set(normalise(text).split(" "))].filter((w) => w.length >= 4 && !STOP.has(w) && !names.has(w) && !/^\d/.test(w));
}

export type Heard = {
  /** Players and sides the commentator talked about. Their topics cool down. */
  tags: string[];
  /** Cards on screen that the commentator has just said. */
  factIds: string[];
};

/**
 * Match one finished phrase from the mic against the cards on screen.
 *
 * A card counts as said when the phrase names who it is about AND either states every number on
 * the card ("sixth" counts as 6) or, for a card without numbers, shares at least two of its words.
 * Naming a player without the substance only cools their topic; the card stays.
 */
export function matchTranscript(store: Store, transcript: string, cards: readonly Pick<Fact, "id" | "text" | "tags">[]): Heard {
  const tags = mentions(store, transcript);
  if (tags.length === 0) return { tags, factIds: [] };
  const said = new Set(numbersIn(transcript));
  const words = new Set(normalise(transcript).split(" "));

  const factIds = cards
    .filter((card) => {
      if (!subjects(card).some((s) => tags.includes(s))) return false;
      const nums = numbersIn(card.text);
      if (nums.length) return nums.every((n) => said.has(n));
      return contentWords(store, card.text).filter((w) => words.has(w)).length >= 2;
    })
    .map((c) => c.id);

  return { tags, factIds };
}
