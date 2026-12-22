"use client";

import { useContext, useState } from "react";
import { SPEEDS } from "@/match-engine";
import { ConsoleContext, useConsole } from "./console-context";
import { describeEvent } from "./describe";

const mmss = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

/** Marker height (px) by event importance: big moments stand tall on the rail. */
const MARKER = { 1: 6, 2: 12, 3: 22 } as const;

/** Play/pause, speed, and the event rail you scrub along. */
export function Controls() {
  const store = useContext(ConsoleContext)!;
  const { toggle, setSpeed } = store.getState();
  const playing = useConsole((s) => s.playing);
  const speed = useConsole((s) => s.speed);
  const fresh = useConsole((s) => s.t === 0 && !s.playing);

  return (
    <div className="sticky bottom-2 z-10 flex flex-col gap-3 rounded-sm border border-hairline bg-rack p-3 shadow-lg shadow-black/40 sm:flex-row sm:items-center lg:static lg:shadow-none">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause replay" : "Play replay"}
          data-invite={fresh || undefined}
          className="play-btn semi-condensed relative min-h-11 min-w-24 rounded-sm bg-ink px-4 text-base font-bold text-glass transition-[background-color,transform] hover:bg-white active:scale-95"
        >
          {playing ? "Pause" : "Play"}
        </button>
        <div role="group" aria-label="Replay speed" className="flex gap-0.5">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              aria-label={`${s}× speed`}
              aria-pressed={speed === s}
              className="semi-condensed min-h-11 min-w-11 rounded-sm px-2 text-sm font-semibold text-ink-muted transition-colors hover:bg-rack-2 hover:text-ink aria-pressed:bg-rack-2 aria-pressed:text-ink aria-pressed:shadow-[inset_0_-2px_0_var(--accent)]"
            >
              {s}×
            </button>
          ))}
        </div>
      </div>
      <EventRail />
    </div>
  );
}

/** Every event on a line, sized by importance; the playhead is a range input laid over it. */
function EventRail() {
  const store = useContext(ConsoleContext)!;
  const { seek } = store.getState();
  const fixture = useConsole((s) => s.store.fixture);
  const consoleStore = useConsole((s) => s.store);
  const t = useConsole((s) => s.t);
  const duration = useConsole((s) => s.duration);
  const pct = (x: number) => `${(Math.min(x, duration) / duration) * 100}%`;
  // Hovering the rail previews the nearest event and lifts the markers around the pointer.
  const [hoverT, setHoverT] = useState<number | null>(null);
  const near =
    hoverT === null
      ? undefined
      : fixture.events.reduce<(typeof fixture.events)[number] | undefined>(
          (best, e) => (Math.abs(e.t - hoverT) < Math.abs((best?.t ?? Infinity) - hoverT) ? e : best),
          undefined,
        );
  const showNear = near && hoverT !== null && Math.abs(near.t - hoverT) < duration * 0.02;

  return (
    <label className="semi-condensed flex min-w-0 flex-1 items-center gap-3 text-xs text-ink-muted">
      <span className="sr-only">Replay position</span>
      <span aria-hidden className="w-10 text-right">
        {mmss(t)}
      </span>
      <span
        className="relative h-11 min-w-40 flex-1"
        onPointerMove={(e) => {
          if (e.pointerType === "touch") return;
          const r = e.currentTarget.getBoundingClientRect();
          setHoverT(((e.clientX - r.left) / r.width) * duration);
        }}
        onPointerLeave={() => setHoverT(null)}
      >
        <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-hairline" />
        <span aria-hidden className="absolute top-1/2 left-0 h-px bg-ink-muted" style={{ width: pct(t) }} />
        {fixture.events.map((e) => (
          <span
            key={e.id}
            aria-hidden
            title={`${e.clock} ${describeEvent(consoleStore, e)}`}
            className={`absolute top-1/2 w-0.5 rounded-full transition-[transform,background-color] duration-200 ${
              e.t <= t ? (e.importance === 3 ? "bg-accent" : "bg-ink") : "bg-ink-faint"
            } ${showNear && near === e ? "!bg-ink" : ""}`}
            style={{
              left: pct(e.t),
              height: MARKER[e.importance],
              transform: `translate(-50%, -50%) scaleY(${hoverT === null ? 1 : 1 + 1.2 * Math.max(0, 1 - Math.abs(e.t - hoverT) / (duration * 0.04))})`,
            }}
          />
        ))}
        {showNear && near && (
          <span
            aria-hidden
            className="rail-tip pointer-events-none absolute bottom-full z-20 mb-1 -translate-x-1/2 whitespace-nowrap rounded-sm border border-hairline bg-glass px-2 py-1 text-xs text-ink shadow-lg shadow-black/40"
            style={{ left: pct(near.t) }}
          >
            <span className="text-ink-muted">{near.clock}</span> {describeEvent(consoleStore, near)}
          </span>
        )}
        <input
          type="range"
          min={0}
          max={Math.ceil(duration)}
          step={1}
          value={t}
          onChange={(e) => seek(Number(e.target.value))}
          aria-valuetext={`${mmss(t)} of ${mmss(duration)}`}
          className="rail-input absolute inset-0 h-full w-full cursor-ew-resize"
        />
      </span>
      <span aria-hidden className="w-10">
        {mmss(duration)}
      </span>
    </label>
  );
}
