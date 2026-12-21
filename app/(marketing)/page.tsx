import type { Metadata } from "next";
import Link from "next/link";
import { buildReel } from "@/landing/reel";
import { ReelPlayer } from "@/landing/reel-player";

export const metadata: Metadata = {
  title: "Spotter: the stat worth saying, the second it matters",
  description:
    "Spotter watches the match with a commentator and puts checked facts in front of them as it happens. Football, basketball and UFC.",
};

const STEPS = [
  {
    title: "Something happens",
    body: "A goal, a three, a knockdown. Each event runs through rules written for its sport: streaks, records, droughts, runs, milestones coming up.",
  },
  {
    title: "The best fact surfaces",
    body: "At most three cards, best first, each with a countdown. Every number comes from the match data. AI can reword a card, and a check throws out any rewrite that changes a number.",
  },
  {
    title: "You say it",
    body: "Press 1, or just say it with the mic on. The card moves to your Said log, and Spotter stops offering that topic for a while.",
  },
] as const;

const KEYS = [
  { keys: ["Space"], label: "Play or pause the replay" },
  { keys: ["1", "2", "3"], label: "Use a card" },
  { keys: ["S"], label: "Spotting board: names, numbers, how to say them, who is close to a milestone" },
  { keys: ["M"], label: "Mic: cards you say leave the screen on their own" },
  { keys: ["⌘", "K"], label: "Jump to a player's next moment, or another match (Ctrl K on Windows)" },
] as const;

const MATCHES = [
  { href: "/booth/football/2022-wc-final", sport: "football", label: "Argentina v France", note: "2022 World Cup final" },
  { href: "/booth/basketball/2016-finals-g7", sport: "basketball", label: "Cavaliers at Warriors", note: "2016 NBA Finals, Game 7" },
  { href: "/booth/ufc/ufc-205-main-event", sport: "ufc", label: "Alvarez v McGregor", note: "UFC 205 main event" },
] as const;

export default function Home() {
  const frames = buildReel();

  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <span className="semi-condensed text-xl font-extrabold tracking-tight">Spotter</span>
        <nav className="flex items-center gap-1 text-sm">
          <a href="#how" className="hidden min-h-9 content-center rounded-sm px-3 text-ink-muted transition-colors hover:text-ink sm:block">
            How it works
          </a>
          <Link href="/booth" className="min-h-9 content-center rounded-sm px-3 text-ink-muted transition-colors hover:text-ink">
            Matches
          </Link>
        </nav>
      </header>

      <main className="flex flex-col">
        {/* Hero: the demo is the hero. */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pt-6 pb-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14 lg:pt-14">
          <div className="min-w-0">
            <h1 className="semi-condensed text-[2.75rem] leading-[0.95] font-extrabold text-balance sm:text-7xl">
              The stat worth saying, the second it matters.
            </h1>
            <p className="mt-6 max-w-lg text-lg text-pretty text-ink-muted">
              Spotter watches the match with you and puts checked facts in front of you as it happens. Football, basketball and UFC, replayed from real match data.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/booth"
                className="min-h-11 content-center rounded-sm bg-ink px-5 font-semibold text-glass transition-opacity hover:opacity-90"
              >
                Open the booth
              </Link>
              <Link
                href="/prep/football/2022-wc-final"
                className="min-h-11 content-center rounded-sm border border-hairline px-5 text-ink transition-colors hover:bg-rack"
              >
                See a spotting board
              </Link>
            </div>
          </div>
          <div className="min-w-0">
            <ReelPlayer frames={frames} />
          </div>
        </section>

        {/* How it works: a real sequence, so it is numbered. */}
        <section id="how" aria-labelledby="how-h" className="border-t border-hairline bg-rack/40">
          <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8">
            <h2 id="how-h" className="semi-condensed max-w-3xl text-balance text-4xl leading-none font-extrabold sm:text-5xl">
              It doesn&apos;t commentate. It spots.
            </h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map((s, n) => (
                <li key={s.title} className="border-t-2 border-ink/80 pt-4">
                  <span className="condensed text-5xl font-extrabold text-ink-muted">{n + 1}</span>
                  <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 text-pretty text-ink-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Booth controls */}
        <section aria-labelledby="keys-h" className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div>
            <h2 id="keys-h" className="semi-condensed text-4xl leading-none font-extrabold sm:text-5xl">
              Eyes on the pitch. Hands on the keys.
            </h2>
            <p className="mt-4 max-w-md text-pretty text-ink-muted">
              Everything in the booth works from the keyboard or a single tap, so you never hunt for a button mid-sentence. Swipe a card away on a tablet.
            </p>
          </div>
          <dl className="flex flex-col">
            {KEYS.map((k) => (
              <div key={k.label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-4 border-b border-hairline py-4 first:pt-0">
                <dt className="flex gap-1.5">
                  {k.keys.map((key) => (
                    <kbd key={key} className="semi-condensed min-w-8 rounded-sm border border-hairline bg-rack px-2 py-1 text-center text-sm font-bold">
                      {key}
                    </kbd>
                  ))}
                </dt>
                <dd className="text-pretty">{k.label}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Positioning */}
        <section aria-labelledby="fit-h" className="border-t border-hairline">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-20 sm:px-8 md:grid-cols-2">
            <h2 id="fit-h" className="semi-condensed text-4xl leading-none font-extrabold sm:text-5xl">
              A stats feed gives you every number. Spotter gives you one.
            </h2>
            <div className="flex flex-col gap-4 text-pretty text-ink-muted">
              <p>
                Commentators already have data: printed notes, research from a stats team, live feeds full of numbers. The hard part is picking the one that fits this moment, and being sure it&apos;s right.
              </p>
              <p>
                Spotter does that picking. It ranks what&apos;s worth saying now, warns you before a milestone lands, and never hands you something you just said. Numbers only ever come from the data, with the source on every card.
              </p>
              <p>
                This version replays three real matches, so the demo always works. The engine reads a match as a stream of events, so a live feed can plug in later.
              </p>
            </div>
          </div>
        </section>

        {/* Pick a match */}
        <section aria-labelledby="try-h" className="border-t border-hairline bg-rack/40">
          <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8">
            <h2 id="try-h" className="semi-condensed text-4xl leading-none font-extrabold sm:text-5xl">
              Call one yourself
            </h2>
            <ul className="mt-10 grid gap-3 md:grid-cols-3">
              {MATCHES.map((m) => (
                <li key={m.href} data-sport={m.sport}>
                  <Link
                    href={m.href}
                    className="group flex h-full items-stretch overflow-hidden rounded-sm border border-hairline bg-rack transition-colors hover:bg-rack-2"
                  >
                    <span aria-hidden className="w-1.5 shrink-0 bg-accent transition-[width] duration-200 group-hover:w-2.5 motion-reduce:transition-none" />
                    <span className="flex flex-col px-5 py-4">
                      <span className="semi-condensed text-2xl font-extrabold">{m.label}</span>
                      <span className="text-sm text-ink-muted">{m.note}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-5 py-8 text-sm text-ink-muted sm:px-8 md:flex-row md:justify-between">
          <p className="max-w-2xl text-pretty">
            Match data: StatsBomb Open Data; NBA play-by-play via shufinskiy/nba_data; UFCStats via Greco1899/scrape_ufc_stats; plus curated public records. Replays of real matches, for demonstration. No team logos or broadcast branding.
          </p>
          <a href="https://github.com/RobertsOpemipo/commentators_friend" className="shrink-0 underline-offset-4 hover:text-ink hover:underline">
            Source on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
