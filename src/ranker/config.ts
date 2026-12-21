/** Every tuning knob for the ranker, in one place. Adjust after playing the demo. */
export const rankerConfig = {
  /** Cards on screen at once. */
  maxVisible: 3,
  /** Facts scoring below this are never shown. */
  minScore: 0.4,
  /** How long a card stays, in wall-clock ms (so it's readable at any replay speed). */
  ttlMs: 12_000,
  /** Milestones are warnings about what's coming; they stay longer. */
  milestoneTtlMs: 18_000,
  /** Small nudge so a milestone beats a plain fact of equal interest. */
  milestoneBonus: 0.05,
  /** A player shown within this much replay time gets a penalty, to spread the coverage. */
  tagCooldownSeconds: 120,
  tagPenalty: 0.15,
  /** Big facts (a hat-trick, a record) skip the cooldown: the star of a big moment should never be held back. */
  cooldownExemptInterest: 0.75,
  /** A topic the commentator just talked about (mic or "use") is penalised for this long. */
  saidWindowSeconds: 300,
  saidPenalty: 0.3,
  /** A visible card loses up to this share of its score as it ages, so fresh facts can replace it. */
  ageDecay: 0.5,
} as const;

export type RankerConfig = { -readonly [K in keyof typeof rankerConfig]: number };
