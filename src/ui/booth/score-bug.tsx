"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useConsole } from "./console-context";
import { describeEvent } from "./describe";
import { SportTexture } from "./sport-texture";

/** The broadcast score bug: team codes, odometer score, clock. The one loud element on the page. */
export function ScoreBug() {
  const fixture = useConsole((s) => s.store.fixture);
  const score = useConsole((s) => s.score);
  const shootout = useConsole((s) => s.shootout);
  const clock = useConsole((s) => s.clock);
  const [home, away] = fixture.sides;
  const moment = useBigMoment();
  const root = useRef<HTMLDivElement>(null);

  // The court/pitch texture drifts a little against the pointer, so the bug feels like glass.
  const onMove = (e: React.PointerEvent) => {
    const el = root.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--px", String((e.clientX - r.left) / r.width - 0.5));
    el.style.setProperty("--py", String((e.clientY - r.top) / r.height - 0.5));
  };
  const onLeave = () => { root.current?.style.setProperty("--px", "0"); root.current?.style.setProperty("--py", "0"); };

  // Flash once per change of score (not on mount, not on seeks that keep the total).
  const total = score.home + score.away;
  const [seen, setSeen] = useState(total);
  const [flashKey, setFlashKey] = useState(0);
  if (seen !== total) {
    setSeen(total);
    setFlashKey((k) => k + 1);
  }

  return (
    <div ref={root} onPointerMove={onMove} onPointerLeave={onLeave} className="relative overflow-hidden rounded-sm border border-hairline bg-rack">
      <div aria-hidden className="bug-parallax absolute -inset-4">
        <SportTexture sport={fixture.sport} />
      </div>
      <AnimatePresence>
        {moment && (
          <motion.div
            key={moment.key}
            aria-hidden
            data-testid="big-moment"
            initial={{ clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: "inset(0 0% 0 0)", transition: { duration: 0.28, ease: [0.2, 0.8, 0.2, 1] } }}
            exit={{ clipPath: "inset(0 0 0 100%)", transition: { duration: 0.32, ease: [0.6, 0, 0.8, 0.4] } }}
            className="absolute inset-0 z-20 flex items-center gap-4 bg-accent px-6 text-on-accent"
          >
            <motion.span
              initial={{ x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1, transition: { delay: 0.12, duration: 0.3 } }}
              className="condensed truncate text-4xl leading-none font-extrabold sm:text-6xl"
            >
              {moment.text}
            </motion.span>
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.2 } }}
              className="condensed ml-auto shrink-0 text-2xl font-bold sm:text-4xl"
            >
              {moment.clock}
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>
      {flashKey > 0 && <div key={flashKey} aria-hidden className="score-flash absolute inset-0 bg-accent" />}
      <div aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-accent" />
      <div className="relative flex items-end justify-between gap-4 py-3 pr-5 pl-6 sm:py-4">
        <p className="sr-only" data-testid="scoreboard" aria-live="polite">
          {`${home.shortName} ${score.label ? `${score.label} ` : ""}${score.home}–${score.away} ${away.shortName}`}
          {shootout && ` (${shootout.home}–${shootout.away} on pens)`}
        </p>
        <div aria-hidden className="flex items-end gap-3 sm:gap-5">
          <TeamCode code={home.shortName} name={home.name} />
          <div className="flex items-end gap-2">
            {score.label && <span className="mb-2 text-sm font-semibold text-ink-muted sm:mb-3">{score.label}</span>}
            <span className="condensed flex items-end text-[3.5rem] leading-[0.85] font-extrabold sm:text-[5.5rem]">
              <Odometer value={score.home} />
              <span className="px-1.5 font-light text-ink-faint">–</span>
              <Odometer value={score.away} />
            </span>
          </div>
          <TeamCode code={away.shortName} name={away.name} />
          {shootout && (
            <span className="semi-condensed mb-1 text-base font-semibold text-ink-muted sm:mb-2">
              {shootout.home}–{shootout.away} on pens
            </span>
          )}
        </div>
        <span className="condensed mb-1 text-2xl font-bold text-ink sm:text-4xl" aria-label="Match clock">
          {clock || "–"}
        </span>
      </div>
    </div>
  );
}

function TeamCode({ code, name }: { code: string; name: string }) {
  return (
    <abbr title={name} className="condensed mb-1 text-2xl font-bold tracking-wide no-underline sm:mb-2 sm:text-4xl">
      {code}
    </abbr>
  );
}

/** Each digit is a 0–9 column that rolls to its value. Width tracks the number of digits. */
function Odometer({ value }: { value: number }) {
  const digits = String(value).split("");
  return (
    <span className="inline-flex">
      {digits.map((d, i) => (
        // Key from the right, so 9 → 10 adds a column on the left instead of re-rolling the units.
        <span key={digits.length - i} className="relative inline-block h-[1em] overflow-hidden leading-none">
          <span className="odometer-column flex flex-col" style={{ transform: `translateY(${-Number(d) * 10}%)` }}>
            {"0123456789".split("").map((n) => (
              <span key={n} className="h-[1em] leading-none">
                {n}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

const MOMENT_MS = 1500;

/**
 * A goal, a big basket or a knockdown gets a broadcast sting: an accent band wipes across the bug
 * with the event, then wipes off to show the new score. Only while playing, and only for an event
 * that just happened (not on a seek that lands after one).
 */
function useBigMoment() {
  const store = useConsole((s) => s.store);
  const latest = useConsole((s) => s.recent[0]);
  const playing = useConsole((s) => s.playing);
  const t = useConsole((s) => s.t);
  const [seen, setSeen] = useState(latest?.id);
  const [moment, setMoment] = useState<{ key: string; text: string; clock: string } | null>(null);
  if (latest?.id !== seen) {
    setSeen(latest?.id);
    if (latest && playing && latest.importance === 3 && t - latest.t < 8)
      setMoment({ key: latest.id, text: describeEvent(store, latest), clock: latest.clock });
  }
  useEffect(() => {
    if (!moment) return;
    const id = setTimeout(() => setMoment(null), MOMENT_MS);
    return () => clearTimeout(id);
  }, [moment]);
  return moment;
}
