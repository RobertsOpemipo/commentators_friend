import { listFixtures, loadFixture, sportScore, type Sport } from "@/stats-store";
import { factsForEvent } from "@/trigger-engine";

/** One beat of the landing page's self-playing demo: a real moment and the card Spotter shows. */
export type ReelFrame = {
  key: string;
  sport: Sport;
  title: string;
  home: string;
  away: string;
  score: { home: number; away: number; label?: string };
  clock: string;
  fact: string;
  milestone: boolean;
  source: string;
};

const PER_MATCH = 3;

/**
 * Picks the best card at each match's biggest moments, straight from the same rules the booth
 * runs. Nothing is written by hand here, so the landing page can't show a fact the booth wouldn't.
 */
export function buildReel(): ReelFrame[] {
  const byMatch = listFixtures().map(({ id }) => {
    const store = loadFixture(id);
    const { fixture } = store;
    const frames: (ReelFrame & { interest: number; type: string })[] = [];
    fixture.events.forEach((e, i) => {
      const best = factsForEvent(store, i)
        .filter((f) => f.eventId === e.id && f.text.length <= 90)
        .sort((a, b) => b.interest - a.interest)[0];
      if (!best) return;
      frames.push({
        key: `${id}-${e.id}`,
        sport: fixture.sport,
        title: fixture.title,
        home: fixture.sides[0].shortName,
        away: fixture.sides[1].shortName,
        score: sportScore(store, i),
        clock: e.clock,
        fact: best.text,
        milestone: best.kind === "milestone",
        source: fixture.source,
        interest: best.interest,
        type: e.type,
      });
    });
    // The most interesting moments, one per kind of event so the reel shows range,
    // then put back in match order so the score only goes up.
    const keep = new Set<string>();
    const kinds = new Set<string>();
    for (const f of [...frames].sort((a, b) => b.interest - a.interest)) {
      if (keep.size === PER_MATCH) break;
      if (kinds.has(f.type)) continue;
      kinds.add(f.type);
      keep.add(f.key);
    }
    return frames
      .filter((f) => keep.has(f.key))
      .map((f): ReelFrame => {
        const { interest, type, ...frame } = f;
        void interest;
        void type;
        return frame;
      });
  });
  // Interleave the sports so the accent changes every beat.
  const out: ReelFrame[] = [];
  for (let i = 0; i < PER_MATCH; i++) for (const m of byMatch) if (m[i]) out.push(m[i]);
  return out;
}
