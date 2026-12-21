"use client";

import { AnimatePresence, LayoutGroup, motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { watchAt } from "@/trigger-engine";
import { SpottingBoard } from "../board/spotting-board";
import { createConsoleStore, type ConsoleStore } from "../console-store";
import { duration, spring } from "../motion";
import { playCardSound } from "../sounds";
import { useReplayLoop } from "../use-replay-loop";
import { SHORTCUTS, useShortcuts } from "../use-shortcuts";
import { CardStack, cardLayoutId } from "./card-stack";
import { CommandPalette } from "./command-palette";
import { ConsoleContext, useConsole } from "./console-context";
import { Controls } from "./controls";
import { describeEvent } from "./describe";
import { Momentum } from "./momentum";
import { ScoreBug } from "./score-bug";

/** The live console for one match. */
export function Booth({ fixtureId }: { fixtureId: string }) {
  const [store] = useState(() => createConsoleStore(fixtureId));
  useReplayLoop(store);
  useShortcuts(store);
  useSportAccent(store);
  useCardSounds(store);

  return (
    <ConsoleContext value={store}>
      <MotionConfig reducedMotion="user">
        <LayoutGroup>
          <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-4 sm:px-6 sm:py-5">
            <Header />
            <div className="grid flex-1 gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <main className="flex min-w-0 flex-col gap-3">
                <ScoreBug />
                <CardStack />
                <Controls />
              </main>
              <aside className="flex min-w-0 flex-col gap-5">
                <Momentum />
                <Timeline />
                <SaidLog />
              </aside>
            </div>
            <Footer />
          </div>
          <BoardPanel />
        </LayoutGroup>
      </MotionConfig>
    </ConsoleContext>
  );
}

/** The page takes the sport's accent. It stays set after leaving, so the next match blends from it. */
function useSportAccent(store: ConsoleStore) {
  useEffect(() => {
    document.documentElement.dataset.sport = store.getState().store.fixture.sport;
  }, [store]);
}

/** A soft sound when a new card lands, if sounds are on. */
function useCardSounds(store: ConsoleStore) {
  useEffect(
    () =>
      store.subscribe((s, prev) => {
        if (!s.sound || s.ranker.visible === prev.ranker.visible) return;
        const before = new Set(prev.ranker.visible.map((c) => c.id));
        const fresh = s.ranker.visible.filter((c) => !before.has(c.id));
        if (fresh.length) playCardSound(fresh.some((c) => c.kind === "milestone") ? "milestone" : "fact");
      }),
    [store],
  );
}

function Header() {
  const { competition, title } = useConsole((s) => s.store.fixture);
  const playing = useConsole((s) => s.playing);
  const sound = useConsole((s) => s.sound);
  const toggleSound = useConsole((s) => s.toggleSound);
  const aiWording = useConsole((s) => s.aiWording);
  const toggleAiWording = useConsole((s) => s.toggleAiWording);
  const board = useConsole((s) => s.board);
  const toggleBoard = useConsole((s) => s.toggleBoard);

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="flex items-center gap-4">
        <Link href="/" className="semi-condensed text-xl font-extrabold tracking-tight">
          Spotter
        </Link>
        <div className="border-l border-hairline pl-4 leading-tight">
          <h1 className="text-sm font-semibold">{title}</h1>
          <p className="text-xs text-ink-muted">{competition}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <CommandPalette />
        <button
          type="button"
          onClick={toggleBoard}
          aria-pressed={board}
          aria-controls="spotting-board"
          className="min-h-9 rounded-sm px-3 text-sm text-ink-muted transition-colors hover:text-ink aria-pressed:text-ink"
        >
          Spotting board
        </button>
        <button
          type="button"
          onClick={toggleAiWording}
          aria-pressed={aiWording}
          title="Reword cards with AI. Numbers are checked; if a check fails, the original wording stays."
          className="min-h-9 rounded-sm px-3 text-sm text-ink-muted transition-colors hover:text-ink aria-pressed:text-ink"
        >
          AI wording {aiWording ? "on" : "off"}
        </button>
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={sound}
          className="min-h-9 rounded-sm px-3 text-sm text-ink-muted transition-colors hover:text-ink aria-pressed:text-ink"
        >
          Sounds {sound ? "on" : "off"}
        </button>
        <Link href="/booth" className="min-h-9 content-center rounded-sm px-3 text-sm text-ink-muted transition-colors hover:text-ink">
          Change match
        </Link>
        {/* Tally light: lit while the replay runs, like a camera's on-air lamp. */}
        <span className="flex items-center gap-2 rounded-sm border border-hairline px-3 py-1.5 text-xs text-ink-muted">
          <span
            aria-hidden
            className={`size-2 rounded-full transition-colors ${playing ? "bg-accent shadow-[0_0_8px_var(--accent)]" : "bg-ink-faint"}`}
          />
          Replay with real data
        </span>
      </div>
    </header>
  );
}

/**
 * The spotting board as a side panel (S). Not modal: the booth keeps its shortcuts while it is
 * open, so a commentator can glance at it and carry on. Players near a milestone pulse.
 */
function BoardPanel() {
  const open = useConsole((s) => s.board);
  const close = useConsole((s) => s.closeBoard);
  const fixture = useConsole((s) => s.store.fixture);
  const watch = useConsole((s) => watchAt(s.store, s.cursor));
  const heading = useRef<HTMLHeadingElement>(null);

  // Opening moves focus to the panel so screen readers announce it; Space still plays.
  useEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          id="spotting-board"
          aria-labelledby="board-h"
          key="board"
          initial={{ x: "100%", opacity: 0.6 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: "100%", opacity: 0, transition: { duration: duration.base } }}
          transition={spring.enter}
          className="fixed inset-y-0 right-0 z-30 flex w-full max-w-md flex-col border-l border-hairline bg-glass/95 shadow-[-24px_0_48px_rgba(0,0,0,0.45)] backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-3 border-b border-hairline px-5 py-3">
            <h2 id="board-h" ref={heading} tabIndex={-1} className="semi-condensed text-xl font-extrabold focus:outline-none">
              Spotting board
            </h2>
            <div className="flex items-center gap-1">
              <Link
                href={`/prep/${fixture.sport}/${fixture.id}`}
                className="min-h-9 content-center rounded-sm px-3 text-sm text-ink-muted transition-colors hover:text-ink"
              >
                Prep page
              </Link>
              <button
                type="button"
                onClick={close}
                className="min-h-9 rounded-sm px-3 text-sm text-ink-muted transition-colors hover:text-ink"
              >
                Close <kbd className="semi-condensed ml-1 font-semibold text-ink">S</kbd>
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
            <SpottingBoard fixtureId={fixture.id} watch={watch} mode="panel" />
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function Timeline() {
  const recent = useConsole((s) => s.recent);
  const store = useConsole((s) => s.store);
  return (
    <section aria-labelledby="timeline-h">
      <h2 id="timeline-h" className="mb-2 text-sm font-semibold">
        Latest events
      </h2>
      <ol className="flex flex-col text-sm">
        <AnimatePresence initial={false}>
          {recent.map((e) => (
            <motion.li
              key={e.id}
              layout="position"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: duration.fast } }}
              transition={spring.layout}
              className="flex gap-3 border-b border-hairline/60 py-1.5"
            >
              <span className="semi-condensed w-16 shrink-0 whitespace-nowrap text-ink-muted">{e.clock}</span>
              <span className={e.importance === 3 ? "font-semibold text-ink" : "text-ink-muted"}>{describeEvent(store, e)}</span>
            </motion.li>
          ))}
        </AnimatePresence>
        {recent.length === 0 && <li className="text-ink-muted">Press Play or Space to start.</li>}
      </ol>
    </section>
  );
}

function SaidLog() {
  const said = useConsole((s) => s.ranker.said);
  return (
    <section aria-labelledby="said-h">
      <h2 id="said-h" className="mb-2 text-sm font-semibold">
        Said <span className="font-normal text-ink-muted">({said.length})</span>
      </h2>
      <ol className="flex flex-col gap-1.5 text-sm text-ink-muted" data-testid="said-log">
        {said.map((c) => (
          <motion.li
            key={c.id}
            layoutId={cardLayoutId(c.id)}
            layout="position"
            transition={spring.layout}
            className="border-l-2 border-accent/60 pl-2.5"
          >
            {c.text}
          </motion.li>
        ))}
        {said.length === 0 && <li className="text-ink-muted">Cards you use land here, so you don&apos;t repeat them.</li>}
      </ol>
    </section>
  );
}

function Footer() {
  const source = useConsole((s) => s.store.fixture.source);
  return (
    <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-4 text-xs text-ink-muted">
      <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Keyboard shortcuts">
        {[...SHORTCUTS, { keys: "⌘K", label: "Search" }].map((s) => (
          <li key={s.keys}>
            <kbd className="semi-condensed font-semibold text-ink">{s.keys}</kbd> {s.label}
          </li>
        ))}
      </ul>
      <p>Data: {source}</p>
    </footer>
  );
}
