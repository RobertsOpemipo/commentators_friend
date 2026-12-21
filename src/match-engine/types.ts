import type { Fixture, MatchEvent } from "@/stats-store";

export type Speed = 1 | 4 | 16 | 64;
export const SPEEDS: readonly Speed[] = [1, 4, 16, 64];

/** What one tick of a source produced. */
export type Tick = {
  /** Events reached since the last tick, in order. These are the ones to react to. */
  events: MatchEvent[];
  /** Index of the last event reached, or -1 before the first. */
  cursor: number;
  /** Current replay time in seconds. */
  t: number;
  /** True when the position jumped (seek). Rebuild derived state from events 0..cursor before reacting to `events`. */
  reset: boolean;
  /** True once the last event has been reached. */
  ended: boolean;
};

/**
 * Anything that can feed the console: a replay today, a live API adapter later.
 * A live source would ignore seek/speed and report `reset: false`.
 */
export interface MatchSource {
  readonly fixture: Fixture;
  readonly duration: number;
  play(): void;
  pause(): void;
  readonly playing: boolean;
  seek(t: number): void;
  setSpeed(speed: Speed): void;
  readonly speed: Speed;
  tick(): Tick;
}

/** Wall-clock milliseconds. Injected so tests can control time. */
export type Clock = () => number;
