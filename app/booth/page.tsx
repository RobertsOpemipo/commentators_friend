import type { Metadata } from "next";
import Link from "next/link";
import { listFixtures, type Sport } from "@/stats-store";

export const metadata: Metadata = {
  title: "Pick a match · Spotter",
  description: "Replay a real match with Spotter: football, basketball or UFC.",
};

const SPORT_LABEL: Record<Sport, string> = { football: "Football", basketball: "Basketball", ufc: "UFC" };

const BLURB: Record<string, string> = {
  "2022-wc-final": "Six goals, a Mbappé hat-trick and a shootout.",
  "2016-finals-g7": "The first comeback from 3–1 down in Finals history.",
  "ufc-205-main-event": "Champion against champion at Madison Square Garden.",
};

export default function MatchPicker() {
  const fixtures = listFixtures();
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-10 px-6 py-12">
      <header className="flex items-baseline justify-between gap-4">
        <Link href="/" className="font-semibold tracking-tight">
          Spotter
        </Link>
        <span className="text-sm text-white/50">Replays use real data</span>
      </header>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Pick a match</h1>
        <p className="mt-2 text-white/60">Press play, and Spotter puts the stats worth saying in front of you as the match unfolds.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-3">
        {fixtures.map((f) => (
          <li key={f.id}>
            <Link
              href={`/booth/${f.sport}/${f.id}`}
              className="group flex h-full flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-5 transition duration-200 hover:-translate-y-1 hover:border-white/30 hover:bg-white/[0.06] focus-visible:-translate-y-1 motion-reduce:transform-none"
            >
              <span className="font-mono text-[11px] uppercase tracking-wider text-white/50">{SPORT_LABEL[f.sport]}</span>
              <span className="text-lg font-semibold leading-snug">{f.title}</span>
              <span className="text-sm text-white/60">
                {f.competition} · {f.date.slice(0, 4)}
              </span>
              {BLURB[f.id] && <span className="text-sm text-white/70">{BLURB[f.id]}</span>}
              <span className="mt-auto pt-2 text-sm text-white/80 transition-transform group-hover:translate-x-1 motion-reduce:transform-none">Open the booth →</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
