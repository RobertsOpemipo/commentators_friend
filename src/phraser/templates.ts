import type { Fact } from "@/stats-store";

/** Where a card's words came from. The numbers always come from the store. */
export type Phrasing = { text: string; by: "template" | "ai" };

/** Every fact's own text is its template: written by the rules, always correct, no AI needed. */
export const templateFor = (fact: Pick<Fact, "text">): Phrasing => ({ text: fact.text, by: "template" });

/** Max words in an AI rewrite (spec: ≤ 15 broadcast-ready words). */
export const MAX_WORDS = 15;

export const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
