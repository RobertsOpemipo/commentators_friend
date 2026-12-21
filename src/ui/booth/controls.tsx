"use client";

import { useContext } from "react";
import { SPEEDS } from "@/match-engine";
import { ConsoleContext, useConsole } from "./console-context";

const mmss = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

/** Play/pause, speed and the replay scrubber. */
export function Controls() {
  const store = useContext(ConsoleContext)!;
  const { toggle, setSpeed, seek } = store.getState();
  const playing = useConsole((s) => s.playing);
  const speed = useConsole((s) => s.speed);
  const t = useConsole((s) => s.t);
  const duration = useConsole((s) => s.duration);

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause replay" : "Play replay"}
        className="min-h-11 min-w-24 rounded-lg bg-white px-4 font-medium text-black hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {playing ? "Pause" : "Play"}
      </button>

      <div role="group" aria-label="Replay speed" className="flex gap-1">
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSpeed(s)}
            aria-label={`${s}× speed`}
            aria-pressed={speed === s}
            className="min-h-11 min-w-11 rounded-lg px-2 font-mono text-sm text-white/60 hover:bg-white/10 aria-pressed:bg-white/15 aria-pressed:text-white focus-visible:outline-2 focus-visible:outline-white"
          >
            {s}×
          </button>
        ))}
      </div>

      <label className="flex min-w-48 flex-1 items-center gap-3 font-mono text-xs text-white/50">
        <span className="sr-only">Replay position</span>
        <span aria-hidden>{mmss(t)}</span>
        <input
          type="range"
          min={0}
          max={Math.ceil(duration)}
          step={1}
          value={t}
          onChange={(e) => seek(Number(e.target.value))}
          className="h-11 flex-1 accent-white"
        />
        <span aria-hidden>{mmss(duration)}</span>
      </label>
    </div>
  );
}
