"use client";

import { useMemo, useState } from "react";
import { momentumSeries, type MomentumPoint } from "@/stats-store";
import { useConsole } from "./console-context";

/** Diverging pair, validated on the panel surface (dataviz validator: all checks pass). */
const HOME = "#338ced";
const AWAY = "#eb6263";

const W = 320;
const H = 112;
const PAD = 6;

/**
 * Who is on top: home minus away over the replay so far, as a step line.
 * Above the line is the home side (blue), below is the away side (red); the side names are
 * written in, so colour is never the only cue. A table view sits underneath.
 */
export function Momentum() {
  const store = useConsole((s) => s.store);
  const t = useConsole((s) => s.t);
  const duration = useConsole((s) => s.duration);
  const playing = useConsole((s) => s.playing);
  const series = useMemo(() => momentumSeries(store), [store]);
  const [hover, setHover] = useState<number | null>(null);
  const [home, away] = store.fixture.sides;

  const visible = series.points.filter((p) => p.t <= t);
  // Fix the scale to the whole match so the chart never rescales mid-replay.
  const extent = Math.max(1, ...series.points.map((p) => Math.abs(p.value)));
  const x = (s: number) => (Math.min(s, duration) / duration) * W;
  const y = (v: number) => H / 2 - (v / extent) * (H / 2 - PAD);
  const decimals = store.fixture.sport === "football" ? 2 : 0;

  // Step-after path: the value holds until the next event changes it, then runs to the playhead.
  let d = "";
  visible.forEach((p, i) => {
    d += i === 0 ? `M${x(p.t)},${y(p.value)}` : `H${x(p.t)}V${y(p.value)}`;
  });
  if (visible.length) d += `H${x(t)}`;
  const area = visible.length ? `${d}V${H / 2}H${x(visible[0].t)}Z` : "";

  const at = (s: number): MomentumPoint | undefined => visible.findLast((p) => p.t <= s);
  const hovered = hover !== null ? at(hover) : undefined;
  const format = (p: MomentumPoint) =>
    p.value === 0 ? "Level" : `${p.value > 0 ? home.shortName : away.shortName} +${Math.abs(p.value).toFixed(decimals)}`;

  return (
    <section aria-labelledby="momentum-h" className="rounded-sm border border-hairline bg-rack p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="momentum-h" className="text-sm font-semibold text-ink">
          {series.label}
        </h2>
        <p className="flex gap-3 text-[11px] text-ink-muted">
          <Legend color={HOME} label={`▲ ${home.shortName} ahead`} />
          <Legend color={AWAY} label={`▼ ${away.shortName} ahead`} />
        </p>
      </div>
      <div className="relative mt-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-28 w-full overflow-visible"
          role="img"
          aria-label={`${series.label}: ${visible.length ? format(visible.at(-1)!) : "no data yet"}`}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setHover(((e.clientX - r.left) / r.width) * duration);
          }}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            <clipPath id="momentum-above">
              <rect x="0" y="0" width={W} height={H / 2} />
            </clipPath>
            <clipPath id="momentum-below">
              <rect x="0" y={H / 2} width={W} height={H / 2} />
            </clipPath>
          </defs>
          <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--hairline)" strokeWidth="1" />
          {area && (
            <>
              <path d={area} fill={HOME} fillOpacity="0.12" clipPath="url(#momentum-above)" />
              <path d={area} fill={AWAY} fillOpacity="0.12" clipPath="url(#momentum-below)" />
              <path d={d} fill="none" stroke={HOME} strokeWidth="2" strokeLinejoin="round" clipPath="url(#momentum-above)" />
              <path d={d} fill="none" stroke={AWAY} strokeWidth="2" strokeLinejoin="round" clipPath="url(#momentum-below)" />
            </>
          )}
          {hovered && hover !== null && hover <= t && (
            <line x1={x(hover)} x2={x(hover)} y1="0" y2={H} stroke="var(--ink-muted)" strokeWidth="1" />
          )}
        </svg>
        {visible.length > 0 && (
          // "Now": where the line is being drawn. Pulses while the replay runs.
          <span
            aria-hidden
            data-live={playing || undefined}
            className="momentum-now pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink"
            style={{ left: `${(Math.min(t, duration) / duration) * 100}%`, top: `${(y(visible.at(-1)!.value) / H) * 100}%` }}
          />
        )}
        {hovered && hover !== null && hover <= t && (
          <div
            className="semi-condensed pointer-events-none absolute -top-7 rounded-sm border border-hairline bg-glass px-2 py-0.5 text-xs whitespace-nowrap text-ink"
            style={{ left: `${(Math.min(hover, duration) / duration) * 100}%`, transform: "translateX(-50%)" }}
          >
            {hovered.clock} · {format(hovered)}
          </div>
        )}
      </div>
      <details className="mt-2 text-xs text-ink-muted">
        <summary className="cursor-pointer hover:text-ink">Show as table</summary>
        <div className="mt-2 max-h-40 overflow-auto">
          <table className="semi-condensed w-full text-left">
            <thead>
              <tr>
                <th className="py-0.5 font-semibold">Clock</th>
                <th className="py-0.5 font-semibold">Who is ahead</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p, i) => (
                <tr key={i}>
                  <td className="py-0.5">{p.clock}</td>
                  <td className="py-0.5 text-ink">{format(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span aria-hidden className="size-2 rounded-[1px]" style={{ background: color }} />
      {label}
    </span>
  );
}
