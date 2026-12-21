"use client";

import { useState } from "react";
import { useConsole } from "./console-context";
import { SportTexture } from "./sport-texture";

/** The broadcast score bug: team codes, odometer score, clock. The one loud element on the page. */
export function ScoreBug() {
  const fixture = useConsole((s) => s.store.fixture);
  const score = useConsole((s) => s.score);
  const shootout = useConsole((s) => s.shootout);
  const clock = useConsole((s) => s.clock);
  const [home, away] = fixture.sides;

  // Flash once per change of score (not on mount, not on seeks that keep the total).
  const total = score.home + score.away;
  const [seen, setSeen] = useState(total);
  const [flashKey, setFlashKey] = useState(0);
  if (seen !== total) {
    setSeen(total);
    setFlashKey((k) => k + 1);
  }

  return (
    <div className="relative overflow-hidden rounded-sm border border-hairline bg-rack">
      <SportTexture sport={fixture.sport} />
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
