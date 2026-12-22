import type { Metadata } from "next";
import Link from "next/link";
import { listFixtures, type Sport } from "@/stats-store";
import { SportTexture } from "@/ui/booth/sport-texture";
import { Wordmark } from "@/ui/logo";
import { Reveal, SpotlightLink } from "@/landing/interactive";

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
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-10 px-6 py-10">
      <header>
        <Link href="/" aria-label="Spotter home" className="rounded-sm">
          <Wordmark />
        </Link>
      </header>
      <div className="max-w-2xl">
        <h1 className="semi-condensed text-5xl leading-none font-extrabold sm:text-7xl">Pick a match</h1>
        <p className="mt-4 text-lg text-ink-muted">
          Press play and Spotter puts the stats worth saying in front of you as the match unfolds. Every number comes from the real match data.
        </p>
      </div>
      <Reveal as="ul" className="grid gap-3 md:grid-cols-3">
        {fixtures.map((f) => (
          <li key={f.id} data-sport={f.sport} className="flex flex-col">
            <SpotlightLink
              href={`/booth/${f.sport}/${f.id}`}
              className="group flex flex-1 min-h-64 flex-col overflow-hidden rounded-sm border border-hairline bg-rack p-5 pl-7 hover:border-ink-faint hover:bg-rack-2"
            >
              <SportTexture sport={f.sport} />
              <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-accent transition-[width] duration-200 group-hover:w-2.5 motion-reduce:transition-none" />
              <span className="relative text-sm font-semibold text-accent">{SPORT_LABEL[f.sport]}</span>
              <span className="semi-condensed relative mt-3 text-3xl leading-tight font-extrabold">{f.title}</span>
              <span className="relative mt-1 text-sm text-ink-muted">
                {f.competition}, {f.date.slice(0, 4)}
              </span>
              <span className="relative mt-4 text-pretty text-ink">{BLURB[f.id]}</span>
              <span className="relative mt-auto pt-6 text-sm font-semibold text-ink underline-offset-4 group-hover:underline">Open the booth</span>
            </SpotlightLink>
            <Link
              href={`/prep/${f.sport}/${f.id}`}
              className="mt-1 min-h-10 content-center rounded-sm px-3 text-sm text-ink-muted transition-colors hover:text-ink"
            >
              Prep the spotting board
            </Link>
          </li>
        ))}
      </Reveal>
    </main>
  );
}
