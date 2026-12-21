import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-white/50">
        Under construction
      </p>
      <h1 className="text-5xl font-semibold tracking-tight">Spotter</h1>
      <p className="max-w-md text-white/70">
        An AI co-pilot for sports commentators. Checked facts at the right
        second for football, basketball and UFC.
      </p>
      <Link
        href="/booth/football/2022-wc-final"
        className="mt-2 rounded-lg bg-white px-5 py-3 font-medium text-black hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        Try the demo: 2022 World Cup final
      </Link>
    </main>
  );
}
