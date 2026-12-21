"use client";

import Link from "next/link";
import { useState } from "react";
import { createConsoleStore } from "../console-store";
import { useReplayLoop } from "../use-replay-loop";
import { SHORTCUTS, useShortcuts } from "../use-shortcuts";
import { CardStack } from "./card-stack";
import { ConsoleContext, useConsole } from "./console-context";
import { Controls } from "./controls";
import { describeEvent } from "./describe";

/** The live console for one match. */
export function Booth({ fixtureId }: { fixtureId: string }) {
  const [store] = useState(() => createConsoleStore(fixtureId));
  useReplayLoop(store);
  useShortcuts(store);

  return (
    <ConsoleContext value={store}>
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 sm:p-6">
        <Header />
        <div className="grid flex-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <main className="flex min-w-0 flex-col gap-4">
            <Scoreboard />
            <CardStack />
            <Controls />
          </main>
          <aside className="flex flex-col gap-6">
            <Timeline />
            <SaidLog />
          </aside>
        </div>
        <Footer />
      </div>
    </ConsoleContext>
  );
}

function Header() {
  const { competition, title } = useConsole((s) => s.store.fixture);
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-baseline gap-3">
        <Link href="/" className="font-semibold tracking-tight">
          Spotter
        </Link>
        <span className="text-sm text-white/50">
          {competition} · {title}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <Link href="/booth" className="text-sm text-white/60 underline-offset-4 transition-colors hover:text-white hover:underline">
          Change match
        </Link>
        <span className="rounded-full border border-white/15 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-white/60">
          Replay · demo data
        </span>
      </div>
    </header>
  );
}

function Scoreboard() {
  const sides = useConsole((s) => s.store.fixture.sides);
  const score = useConsole((s) => s.score);
  const shootout = useConsole((s) => s.shootout);
  const clock = useConsole((s) => s.clock);
  const [home, away] = sides;

  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-5 py-4">
      <div className="flex items-center gap-4 text-2xl font-semibold tabular-nums sm:text-3xl" data-testid="scoreboard">
        <span>{home.shortName}</span>
        <span>
          {score.label && <span className="mr-2 text-sm font-normal text-white/50">{score.label}</span>}
          {score.home}–{score.away}
        </span>
        <span>{away.shortName}</span>
        {shootout && (
          <span className="text-base font-normal text-white/60">
            ({shootout.home}–{shootout.away} pens)
          </span>
        )}
      </div>
      <span className="font-mono text-lg text-white/70" aria-label="Match clock">
        {clock || "–"}
      </span>
    </div>
  );
}

function Timeline() {
  const recent = useConsole((s) => s.recent);
  const store = useConsole((s) => s.store);
  return (
    <section aria-labelledby="timeline-h">
      <h2 id="timeline-h" className="mb-2 font-mono text-[11px] uppercase tracking-wider text-white/50">
        Timeline
      </h2>
      <ol className="flex flex-col gap-1 text-sm">
        {recent.map((e) => (
          <li key={e.id} className="flex gap-3">
            <span className="w-20 shrink-0 whitespace-nowrap font-mono text-white/40">{e.clock}</span>
            <span className={e.importance === 3 ? "font-medium" : "text-white/70"}>{describeEvent(store, e)}</span>
          </li>
        ))}
        {recent.length === 0 && <li className="text-white/40">Press Play or Space to start.</li>}
      </ol>
    </section>
  );
}

function SaidLog() {
  const said = useConsole((s) => s.ranker.said);
  return (
    <section aria-labelledby="said-h">
      <h2 id="said-h" className="mb-2 font-mono text-[11px] uppercase tracking-wider text-white/50">
        Said ({said.length})
      </h2>
      <ol className="flex flex-col gap-2 text-sm text-white/60" data-testid="said-log">
        {said.map((c) => (
          <li key={c.id}>{c.text}</li>
        ))}
        {said.length === 0 && <li className="text-white/40">Cards you use land here, so you don&apos;t repeat them.</li>}
      </ol>
    </section>
  );
}

function Footer() {
  const source = useConsole((s) => s.store.fixture.source);
  return (
    <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs text-white/40">
      <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Keyboard shortcuts">
        {SHORTCUTS.map((s) => (
          <li key={s.keys}>
            <kbd className="font-mono text-white/70">{s.keys}</kbd> {s.label}
          </li>
        ))}
      </ul>
      <p>Data: {source}</p>
    </footer>
  );
}
