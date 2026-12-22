import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listFixtures, loadFixture } from "@/stats-store";
import { SpottingBoard } from "@/ui/board/spotting-board";
import { Wordmark } from "@/ui/logo";

export function generateStaticParams() {
  return listFixtures().map((f) => ({ sport: f.sport, matchId: f.id }));
}

export async function generateMetadata(props: PageProps<"/prep/[sport]/[matchId]">): Promise<Metadata> {
  const { matchId } = await props.params;
  const fixture = listFixtures().find((f) => f.id === matchId);
  return { title: fixture ? `Prep: ${fixture.title} · Spotter` : "Prep · Spotter" };
}

/** The spotting board: everything to read before going on air. */
export default async function PrepPage(props: PageProps<"/prep/[sport]/[matchId]">) {
  const { sport, matchId } = await props.params;
  const summary = listFixtures().find((f) => f.id === matchId && f.sport === sport);
  if (!summary) notFound();
  const { fixture } = loadFixture(summary.id);

  return (
    <main data-sport={fixture.sport} className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/" aria-label="Spotter home" className="rounded-sm">
          <Wordmark />
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link href="/booth" className="min-h-9 content-center rounded-sm px-3 text-ink-muted transition-colors hover:text-ink">
            Change match
          </Link>
          <Link
            href={`/booth/${fixture.sport}/${fixture.id}`}
            className="min-h-9 content-center rounded-sm bg-accent px-4 font-semibold text-on-accent transition-opacity hover:opacity-90"
          >
            Open the booth
          </Link>
        </nav>
      </header>
      <div>
        <p className="text-sm font-semibold text-accent">Spotting board</p>
        <h1 className="semi-condensed mt-1 text-4xl leading-none font-extrabold sm:text-6xl">{fixture.title}</h1>
        <p className="mt-3 text-ink-muted">
          {fixture.competition}, {fixture.venue}, {new Date(`${fixture.date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
        </p>
      </div>
      <SpottingBoard fixtureId={fixture.id} mode="page" />
    </main>
  );
}
