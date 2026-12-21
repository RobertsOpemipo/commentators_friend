import type { Fixture } from "@/stats-store";
import type { Clock, MatchSource, Speed, Tick } from "./types";

/**
 * Replays a fixture as if live.
 *
 * Replay time is a pure function of (anchorT, anchorWall, speed): no accumulated deltas,
 * so pausing, seeking and speed changes can't drift. `tick()` is called once per animation
 * frame by the UI (or by hand in tests).
 */
export class ReplaySource implements MatchSource {
  readonly fixture: Fixture;
  readonly duration: number;

  #clock: Clock;
  #speed: Speed = 1;
  #playing = false;
  /** Replay time at the last anchor. */
  #anchorT = 0;
  /** Wall time at the last anchor. */
  #anchorWall = 0;
  /** Index of the last event already emitted. */
  #cursor = -1;
  #pendingReset = false;

  constructor(fixture: Fixture, clock: Clock = () => performance.now()) {
    this.fixture = fixture;
    this.duration = fixture.events.at(-1)?.t ?? 0;
    this.#clock = clock;
  }

  get playing() {
    return this.#playing;
  }

  get speed() {
    return this.#speed;
  }

  /** Current replay time in seconds, clamped to the fixture. */
  get t(): number {
    if (!this.#playing) return this.#anchorT;
    const elapsed = ((this.#clock() - this.#anchorWall) / 1000) * this.#speed;
    return Math.min(this.duration, this.#anchorT + elapsed);
  }

  play() {
    if (this.#playing) return;
    if (this.t >= this.duration) this.seek(0);
    this.#reanchor();
    this.#playing = true;
  }

  pause() {
    if (!this.#playing) return;
    this.#reanchor();
    this.#playing = false;
  }

  setSpeed(speed: Speed) {
    this.#reanchor();
    this.#speed = speed;
  }

  /**
   * Jump to `t`. Events before `t` count as already reached, without being emitted,
   * so the console rebuilds its state instead of replaying a burst of cards.
   * Events exactly at `t` are still ahead: seeking to an event's time shows it on play.
   */
  seek(t: number) {
    const target = Math.max(0, Math.min(this.duration, t));
    this.#anchorT = target;
    this.#anchorWall = this.#clock();
    this.#cursor = this.#lastIndexBefore(target);
    this.#pendingReset = true;
  }

  tick(): Tick {
    const t = this.t;
    const events = [];
    const all = this.fixture.events;
    // While paused, nothing new is reached (a seek still reports its reset).
    while (this.#playing && this.#cursor + 1 < all.length && all[this.#cursor + 1].t <= t) {
      events.push(all[++this.#cursor]);
    }
    const reset = this.#pendingReset;
    this.#pendingReset = false;
    const ended = this.#cursor === all.length - 1;
    if (ended && this.#playing) this.pause();
    return { events, cursor: this.#cursor, t, reset, ended };
  }

  #reanchor() {
    this.#anchorT = this.t;
    this.#anchorWall = this.#clock();
  }

  #lastIndexBefore(t: number): number {
    const all = this.fixture.events;
    let i = -1;
    while (i + 1 < all.length && all[i + 1].t < t) i++;
    return i;
  }
}
