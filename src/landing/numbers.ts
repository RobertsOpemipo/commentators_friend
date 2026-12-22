import { listFixtures, loadFixture, type Sport } from "@/stats-store";
import { factsForEvent } from "@/trigger-engine";

/** One number on the hero's number wall, with the sport it came from. */
export type WallNumber = { text: string; sport: Sport };

const NUMBER = /\d+(?:[–:.]\d+)?'?/g;

/**
 * Every number the booth's own rules put on a card across the three matches, deduped and in a
 * fixed shuffled order (no Math.random, so server and client agree). Nothing is invented here.
 */
export function numberWall(limit = 160): WallNumber[] {
  const seen = new Set<string>();
  const out: WallNumber[] = [];
  for (const { id } of listFixtures()) {
    const store = loadFixture(id);
    const sport = store.fixture.sport;
    store.fixture.events.forEach((_, i) => {
      for (const f of factsForEvent(store, i)) {
        for (const text of f.text.match(NUMBER) ?? []) {
          const key = `${sport}:${text}`;
          if (text.length > 6 || seen.has(key)) continue;
          seen.add(key);
          out.push({ text, sport });
        }
      }
    });
  }
  // Deterministic shuffle so the sports mix across the wall.
  const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return out
    .map((n) => ({ n, k: hash(n.sport + n.text) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, limit)
    .map(({ n }) => n);
}
