import type { Fact } from "@/stats-store";
import { rankerConfig, type RankerConfig } from "./config";

/** A fact on screen. */
export type Card = Fact & {
  score: number;
  /** Wall-clock ms. The countdown bar runs from shownAt to expiresAt. */
  shownAt: number;
  expiresAt: number;
  pinned: boolean;
};

export type RankerState = {
  /** Highest score first. */
  visible: Card[];
  /** Cards the commentator used, newest first. */
  said: Card[];
  /** Fact ids already offered, shown or dropped. A fact is offered once. */
  seen: Record<string, true>;
  /** Tag → replay time it was last shown on a card. */
  shownTags: Record<string, number>;
  /** Tag → replay time the commentator last talked about it. */
  saidTags: Record<string, number>;
};

/** Side ids are on almost every fact, so they don't count towards cooldowns. */
const BROAD_TAGS = new Set(["home", "away"]);

export function initialRankerState(): RankerState {
  return { visible: [], said: [], seen: {}, shownTags: {}, saidTags: {} };
}

/** Base score before competing with what's on screen. */
export function scoreFact(state: RankerState, fact: Fact, cfg: RankerConfig = rankerConfig): number {
  let score = fact.interest + (fact.kind === "milestone" ? cfg.milestoneBonus : 0);
  const tags = fact.tags.filter((t) => !BROAD_TAGS.has(t));
  const recent = (map: Record<string, number>, window: number) =>
    tags.some((t) => map[t] !== undefined && fact.t - map[t] >= 0 && fact.t - map[t] <= window);
  if (fact.interest < cfg.cooldownExemptInterest && recent(state.shownTags, cfg.tagCooldownSeconds)) score -= cfg.tagPenalty;
  if (recent(state.saidTags, cfg.saidWindowSeconds)) score -= cfg.saidPenalty;
  return score;
}

/** A card's score as it competes for space: older cards weigh less. Pinned cards always stay. */
function liveScore(card: Card, now: number, cfg: RankerConfig): number {
  if (card.pinned) return Infinity;
  const life = card.expiresAt - card.shownAt;
  const age = Math.min(1, Math.max(0, (now - card.shownAt) / life));
  return card.score * (1 - cfg.ageDecay * age);
}

/**
 * Offer new facts. The best ones join the screen, displacing weaker or older cards.
 * Anything that doesn't make it is dropped: live moments don't come back.
 */
export function offer(state: RankerState, facts: Fact[], now: number, cfg: RankerConfig = rankerConfig): RankerState {
  const seen = { ...state.seen };
  const fresh: Card[] = [];
  for (const fact of facts) {
    if (seen[fact.id]) continue;
    seen[fact.id] = true;
    const score = scoreFact(state, fact, cfg);
    if (score < cfg.minScore) continue;
    const ttl = fact.kind === "milestone" ? cfg.milestoneTtlMs : cfg.ttlMs;
    fresh.push({ ...fact, score, shownAt: now, expiresAt: now + ttl, pinned: false });
  }
  if (fresh.length === 0) return { ...state, seen };

  const ranked = [...state.visible, ...fresh]
    .map((card, order) => ({ card, live: liveScore(card, now, cfg), order }))
    // Higher score first; on a tie the newer card wins.
    .sort((a, b) => b.live - a.live || b.order - a.order)
    .slice(0, cfg.maxVisible)
    .map((x) => x.card);

  const shownTags = { ...state.shownTags };
  for (const card of ranked) {
    if (fresh.includes(card)) for (const tag of card.tags) shownTags[tag] = card.t;
  }
  return { ...state, seen, visible: sortVisible(ranked), shownTags };
}

/** Remove cards whose time is up. Pinned cards stay. */
export function expire(state: RankerState, now: number): RankerState {
  const visible = state.visible.filter((c) => c.pinned || c.expiresAt > now);
  return visible.length === state.visible.length ? state : { ...state, visible };
}

/** The commentator used a card: it moves to the said log and its topics cool down. */
export function markUsed(state: RankerState, id: string): RankerState {
  const card = state.visible.find((c) => c.id === id);
  if (!card) return state;
  const saidTags = { ...state.saidTags };
  for (const tag of card.tags) saidTags[tag] = card.t;
  return {
    ...state,
    visible: state.visible.filter((c) => c.id !== id),
    said: [card, ...state.said],
    saidTags,
  };
}

export function dismiss(state: RankerState, id: string): RankerState {
  return { ...state, visible: state.visible.filter((c) => c.id !== id) };
}

export function togglePin(state: RankerState, id: string): RankerState {
  return {
    ...state,
    visible: sortVisible(state.visible.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c))),
  };
}

/**
 * The commentator said something (mic listener, Phase 7).
 * Fact ids are never offered; tags are penalised for a while.
 */
export function markSaid(state: RankerState, said: { factIds?: string[]; tags?: string[]; t: number }): RankerState {
  const seen = { ...state.seen };
  for (const id of said.factIds ?? []) seen[id] = true;
  const saidTags = { ...state.saidTags };
  for (const tag of said.tags ?? []) saidTags[tag] = said.t;
  return {
    ...state,
    seen,
    saidTags,
    visible: state.visible.filter((c) => c.pinned || !said.factIds?.includes(c.id)),
  };
}

/** Pinned first, then by score. Keys 1-2-3 map to this order. */
function sortVisible(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.score - a.score);
}
