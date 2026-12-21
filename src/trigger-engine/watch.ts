import type { Fact, Store } from "@/stats-store";
import { factsForEvent } from "./index";

/** A milestone a player (or a side) is close to, for the spotting board's pulsing ring. */
export type Watch = { text: string; factId: string };

/** Participant or side id → what to watch for, oldest first. No entry when nothing is close. */
export type WatchList = ReadonlyMap<string, readonly Watch[]>;

type Entry = Watch & { type: string; family: string };

const ENDS = new Set(["full_time", "finish", "decision"]);
const EMPTY: WatchList = new Map();

/**
 * Which kind of milestone a fact is ("hat-trick", "golden-boot"…), so a newer one of the same
 * kind replaces the older. Milestone keys are "<kind>-<player, side or event id>-<numbers>".
 */
function family(f: Fact): string {
  let key = f.id.replace(/^ms:/, "");
  for (const tag of f.tags) key = key.replaceAll(`-${tag}`, "");
  return key.replace(/-e\d+-[a-z-]+$/, "").replace(/(-\d+)+$/, "");
}

/** Who a milestone is about: its players, or the side when it names no player. */
function subjects(store: Store, f: Fact): string[] {
  const people = f.tags.filter((t) => store.person(t));
  return people.length ? people : f.tags.filter((t) => t === "home" || t === "away");
}

/** Per store: the watch list after each event. Built once, so the booth can read it every frame. */
const timelines = new WeakMap<Store, WatchList[]>();

function build(store: Store): WatchList[] {
  const out: WatchList[] = [];
  let open = new Map<string, Entry[]>();
  store.fixture.events.forEach((event, i) => {
    const next = new Map<string, Entry[]>();
    if (!ENDS.has(event.type)) {
      // The thing being watched happened (or can't any more): the third goal, the sixth foul, a red.
      for (const [id, list] of open) {
        const mine = id === event.playerId || id === event.side;
        const left = list.filter((w) => !(mine && w.type === event.type) && !(id === event.playerId && event.type === "red"));
        if (left.length) next.set(id, left);
      }
      for (const f of factsForEvent(store, i)) {
        if (f.kind !== "milestone") continue;
        const entry: Entry = { text: f.text, factId: f.id, type: event.type, family: family(f) };
        for (const id of subjects(store, f)) {
          next.set(id, [...(next.get(id) ?? []).filter((w) => w.family !== entry.family), entry]);
        }
      }
    }
    open = next;
    out.push(next);
  });
  return out;
}

/** What each player or side is close to, as of event index `cursor` (−1 = before kick-off). */
export function watchAt(store: Store, cursor: number): WatchList {
  if (cursor < 0) return EMPTY;
  let timeline = timelines.get(store);
  if (!timeline) {
    timeline = build(store);
    timelines.set(store, timeline);
  }
  return timeline[Math.min(cursor, timeline.length - 1)] ?? EMPTY;
}
