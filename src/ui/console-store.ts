import { createStore, type StoreApi } from "zustand/vanilla";
import { ReplaySource, SPEEDS, type Clock, type Speed } from "@/match-engine";
import { dismiss, expire, initialRankerState, offer, togglePin, markUsed, type Card, type RankerState } from "@/ranker";
import { loadFixture, shootoutScore, sportScore, type MatchEvent, type Score, type Shootout, type Store } from "@/stats-store";
import { factsForEvent } from "@/trigger-engine";

/** Everything the booth renders. Updated once per animation frame at most. */
export type ConsoleState = {
  store: Store;
  playing: boolean;
  speed: Speed;
  ended: boolean;
  /** Replay time in whole seconds (enough for the progress bar; avoids 60 renders a second). */
  t: number;
  duration: number;
  /** Index of the last event reached. */
  cursor: number;
  /** Broadcast clock of the last event reached, e.g. "81'". */
  clock: string;
  /** Goals, points, or knockdowns (UFC, labelled "KD"). */
  score: Score & { label?: string };
  shootout: Shootout | null;
  /** Most recent events first, for the timeline. */
  recent: MatchEvent[];
  ranker: RankerState;
  /** Console time in ms: wall time that only advances while playing. Cards expire against it. */
  consoleMs: number;
  /** UI sounds for new cards and milestones. Off by default (spec). */
  sound: boolean;
  /** Ask the AI phraser to reword cards (numbers checked). On by default; no-op without AI Gateway. */
  aiWording: boolean;
  /** Spotting board panel open (S). */
  board: boolean;

  toggleBoard: () => void;
  closeBoard: () => void;
  toggleSound: () => void;
  toggleAiWording: () => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  setSpeed: (speed: Speed) => void;
  faster: () => void;
  slower: () => void;
  /** Jump to replay time `t` (seconds). */
  seek: (t: number) => void;
  /** Move by `seconds` of replay time (negative = back). */
  scrub: (seconds: number) => void;
  takeCard: (index: number) => void;
  dismissCard: (index: number) => void;
  pinCard: (index: number) => void;
  /** Advance one animation frame. `now` is wall-clock ms. */
  frame: (now: number) => void;
};

export type ConsoleStore = StoreApi<ConsoleState>;

const RECENT_LIMIT = 8;

/** Score, shootout and timeline as of `cursor`, rebuilt from scratch (used after a seek). */
function derived(store: Store, cursor: number) {
  const events = store.fixture.events;
  const shootout = shootoutScore(store, cursor);
  return {
    cursor,
    clock: events[cursor]?.clock ?? "",
    score: sportScore(store, cursor),
    shootout: shootout.kicks.home + shootout.kicks.away > 0 ? shootout : null,
    recent: events.slice(Math.max(0, cursor - RECENT_LIMIT + 1), cursor + 1).reverse(),
  };
}

export function createConsoleStore(fixtureId: string, clock: Clock = () => performance.now()): ConsoleStore {
  const store = loadFixture(fixtureId);
  const source = new ReplaySource(store.fixture, clock);
  let lastWall: number | null = null;

  return createStore<ConsoleState>()((set, get) => {
    const card = (index: number): Card | undefined => get().ranker.visible[index];
    const sync = () => set({ playing: source.playing, speed: source.speed, t: Math.floor(source.t) });

    return {
      store,
      playing: false,
      speed: source.speed,
      ended: false,
      t: 0,
      duration: source.duration,
      ranker: initialRankerState(),
      consoleMs: 0,
      sound: false,
      aiWording: true,
      board: false,
      ...derived(store, -1),

      play: () => {
        source.play();
        sync();
      },
      pause: () => {
        source.pause();
        sync();
      },
      toggle: () => (source.playing ? get().pause() : get().play()),
      toggleSound: () => set({ sound: !get().sound }),
      toggleBoard: () => set({ board: !get().board }),
      closeBoard: () => set({ board: false }),
      toggleAiWording: () => set({ aiWording: !get().aiWording }),
      setSpeed: (speed) => {
        source.setSpeed(speed);
        sync();
      },
      faster: () => get().setSpeed(SPEEDS[Math.min(SPEEDS.length - 1, SPEEDS.indexOf(source.speed) + 1)]),
      slower: () => get().setSpeed(SPEEDS[Math.max(0, SPEEDS.indexOf(source.speed) - 1)]),
      seek: (t) => {
        source.seek(t);
        sync();
      },
      scrub: (seconds) => get().seek(source.t + seconds),
      takeCard: (index) => {
        const c = card(index);
        if (c) set({ ranker: markUsed(get().ranker, c.id) });
      },
      dismissCard: (index) => {
        const c = card(index);
        if (c) set({ ranker: dismiss(get().ranker, c.id) });
      },
      pinCard: (index) => {
        const c = card(index);
        if (c) set({ ranker: togglePin(get().ranker, c.id) });
      },

      frame: (now) => {
        const state = get();
        const delta = lastWall === null || !state.playing ? 0 : now - lastWall;
        lastWall = now;
        const consoleMs = state.consoleMs + delta;

        const tick = source.tick();
        let ranker = tick.reset ? initialRankerState() : state.ranker;
        ranker = expire(ranker, consoleMs);
        const facts = tick.events.flatMap((e) => factsForEvent(store, store.indexOf(e.id)));
        if (facts.length) ranker = offer(ranker, facts, consoleMs);

        const t = Math.floor(tick.t);
        const changed = tick.reset || tick.events.length > 0 || ranker !== state.ranker || t !== state.t || source.playing !== state.playing;
        // Console time always advances, but only re-render when something visible changed.
        if (!changed) {
          set({ consoleMs });
          return;
        }
        set({
          consoleMs,
          ranker,
          t,
          ended: tick.ended,
          playing: source.playing,
          ...(tick.reset || tick.events.length ? derived(store, tick.cursor) : {}),
        });
      },
    };
  });
}
