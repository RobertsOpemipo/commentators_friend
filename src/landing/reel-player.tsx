"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { spring } from "@/ui/motion";
import { SportTexture } from "@/ui/booth/sport-texture";
import type { ReelFrame } from "./reel";
import { Wordmark } from "@/ui/logo";

const BEAT_MS = 3400;
const SPORT_LABEL = { football: "Football", basketball: "Basketball", ufc: "UFC" } as const;

/**
 * The landing hero: a small booth that plays itself, one real moment per beat.
 * It pauses when off screen or in a background tab, and has its own pause button.
 */
export function ReelPlayer({ frames }: { frames: ReelFrame[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const f = frames[i];

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (paused || !onScreen) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") setI((n) => (n + 1) % frames.length);
    }, BEAT_MS);
    return () => clearInterval(id);
  }, [paused, onScreen, frames.length]);

  return (
    <MotionConfig reducedMotion="user">
      <div ref={root} data-sport={f.sport} className="reel relative">
        <div className="overflow-hidden rounded-sm border border-hairline bg-glass shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]">
          {/* Window bar: which match, and the tally light */}
          <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-2.5 text-xs">
            <span className="flex min-w-0 items-center gap-2">
              <Wordmark size="text-xs" />
              <span className="truncate text-ink-muted">
                <span className="text-accent">{SPORT_LABEL[f.sport]}</span> {f.title}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2 text-ink-muted">
              <span aria-hidden className={`size-2 rounded-full ${paused ? "bg-ink-faint" : "bg-accent shadow-[0_0_8px_var(--accent)]"}`} />
              Replay
            </span>
          </div>

          <div className="flex flex-col gap-2 p-3 sm:p-4">
            {/* Score bug */}
            <div className="relative overflow-hidden rounded-sm border border-hairline bg-rack">
              <SportTexture sport={f.sport} />
              <div aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-accent" />
              <div className="relative flex items-end justify-between gap-3 py-3 pr-4 pl-5">
                <div className="flex items-end gap-3">
                  <span className="condensed mb-1 text-xl font-bold sm:text-2xl">{f.home}</span>
                  <span className="flex items-end gap-1.5">
                    {f.score.label && <span className="mb-1.5 text-xs font-semibold text-ink-muted">{f.score.label}</span>}
                    <Flip value={`${f.score.home}–${f.score.away}`} className="condensed text-5xl leading-[0.85] font-extrabold sm:text-6xl" />
                  </span>
                  <span className="condensed mb-1 text-xl font-bold sm:text-2xl">{f.away}</span>
                </div>
                <Flip value={f.clock} className="condensed mb-1 text-xl font-bold sm:text-2xl" />
              </div>
            </div>

            {/* The card */}
            <div className="relative min-h-[6.5rem] sm:min-h-[5.5rem]">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.div
                  key={f.key}
                  initial={{ x: 64, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: -48, opacity: 0, transition: { duration: 0.2 } }}
                  transition={spring.enter}
                  className="relative flex overflow-hidden rounded-sm border border-hairline bg-rack"
                >
                  <span aria-hidden className="condensed grid w-12 shrink-0 place-items-center bg-accent text-3xl font-extrabold text-on-accent">
                    1
                  </span>
                  <div className="flex flex-1 flex-col justify-center gap-1 px-4 py-3">
                    {f.milestone && <span className="text-xs font-semibold text-accent">Coming up</span>}
                    <p className="text-pretty text-lg leading-snug sm:text-xl">{f.fact}</p>
                  </div>
                  <span aria-hidden key={`bar-${f.key}-${paused}`} className={`countdown absolute inset-x-0 bottom-0 h-0.5 origin-left bg-accent ${paused ? "opacity-40" : ""}`} style={{ animationDuration: `${BEAT_MS}ms`, animationPlayState: paused ? "paused" : "running" }} />
                </motion.div>
              </AnimatePresence>
            </div>
            <p className="truncate text-[11px] text-ink-muted">Source: {f.source}</p>
          </div>
        </div>

        {/* Controls: pause, and a step per moment (the reel is a sequence) */}
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            className="min-h-9 shrink-0 rounded-sm border border-hairline px-3 text-sm text-ink-muted transition-colors hover:text-ink"
          >
            {paused ? "Play demo" : "Pause demo"}
          </button>
          <ol className="flex flex-1 gap-1" aria-label="Demo moments">
            {frames.map((fr, n) => (
              <li key={fr.key} className="flex-1">
                <button
                  type="button"
                  onClick={() => setI(n)}
                  aria-label={`${SPORT_LABEL[fr.sport]}, ${fr.clock}: ${fr.fact}`}
                  aria-current={n === i ? "step" : undefined}
                  data-sport={fr.sport}
                  className="block h-9 w-full py-4"
                >
                  <span className={`block h-1 rounded-full transition-colors ${n === i ? "bg-accent" : "bg-hairline hover:bg-ink-faint"}`} />
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </MotionConfig>
  );
}

/** A value that rolls up when it changes (score, clock). */
function Flip({ value, className }: { value: string; className: string }) {
  return (
    <span className={`relative inline-flex overflow-hidden ${className}`}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          initial={{ y: "70%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-70%", opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
