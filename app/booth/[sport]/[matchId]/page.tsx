import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listFixtures } from "@/stats-store";
import { Booth } from "@/ui/booth/booth";

// Pre-render every match we have a fixture for. Unknown ids hit notFound() below.
export function generateStaticParams() {
  return listFixtures().map((f) => ({ sport: f.sport, matchId: f.id }));
}

export async function generateMetadata(props: PageProps<"/booth/[sport]/[matchId]">): Promise<Metadata> {
  const { matchId } = await props.params;
  const fixture = listFixtures().find((f) => f.id === matchId);
  return { title: fixture ? `${fixture.title} · Spotter booth` : "Spotter booth" };
}

export default async function BoothPage(props: PageProps<"/booth/[sport]/[matchId]">) {
  const { sport, matchId } = await props.params;
  const fixture = listFixtures().find((f) => f.id === matchId && f.sport === sport);
  if (!fixture) notFound();
  return <Booth fixtureId={fixture.id} />;
}
