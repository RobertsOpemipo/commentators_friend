"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { SPEEDS } from "@/match-engine";
import { listFixtures } from "@/stats-store";
import { fade } from "../motion";
import { ConsoleContext, useConsole } from "./console-context";

/** Lower case, accents removed: "di maria" finds "Di María". */
const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

type Command = { id: string; group: string; label: string; hint?: string; run: () => void };

/** Seconds of lead-in before a player's moment when jumping to it. */
const LEAD_IN = 5;

/** ⌘K / Ctrl+K: jump to a player's next moment, switch match, change speed or sound. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="flex min-h-9 items-center gap-2 rounded-sm border border-hairline px-3 text-sm text-ink-muted transition-colors hover:border-ink-faint hover:text-ink"
      >
        Search
        <kbd className="semi-condensed hidden rounded-[2px] bg-rack-2 px-1.5 text-xs text-ink sm:inline">⌘K</kbd>
      </button>
      <AnimatePresence>{open && <Palette onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const store = useContext(ConsoleContext)!;
  const router = useRouter();
  const fixture = useConsole((s) => s.store.fixture);
  const sound = useConsole((s) => s.sound);
  const aiWording = useConsole((s) => s.aiWording);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  // Give focus back to whatever had it when the palette closes.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    input.current?.focus();
    return () => previous?.focus();
  }, []);

  const commands = useMemo<Command[]>(() => {
    const s = store.getState();
    const jumpTo = (playerId: string) => () => {
      const { t } = store.getState();
      const events = fixture.events.filter((e) => e.playerId === playerId || e.otherPlayerId === playerId);
      const next = events.find((e) => e.t > t + LEAD_IN) ?? events[0];
      if (!next) return;
      s.seek(Math.max(0, next.t - LEAD_IN));
      s.play();
    };
    const involved = new Set(fixture.events.flatMap((e) => [e.playerId, e.otherPlayerId]));
    return [
      { id: "play", group: "Replay", label: store.getState().playing ? "Pause" : "Play", hint: "Space", run: s.toggle },
      ...SPEEDS.map((sp) => ({ id: `speed-${sp}`, group: "Replay", label: `Speed ${sp}×`, run: () => s.setSpeed(sp) })),
      { id: "board", group: "Prep", label: "Spotting board", hint: "S", run: s.toggleBoard },
      { id: "prep", group: "Prep", label: "Open the prep page", run: () => router.push(`/prep/${fixture.sport}/${fixture.id}`) },
      { id: "sound", group: "Settings", label: sound ? "Turn UI sounds off" : "Turn UI sounds on", run: s.toggleSound },
      { id: "ai", group: "Settings", label: aiWording ? "Turn AI wording off" : "Turn AI wording on", run: s.toggleAiWording },
      ...fixture.participants
        .filter((p) => involved.has(p.id))
        .map((p) => ({ id: `player-${p.id}`, group: "Players", label: p.name, hint: "Jump to next moment", run: jumpTo(p.id) })),
      ...listFixtures()
        .filter((f) => f.id !== fixture.id)
        .map((f) => ({ id: `match-${f.id}`, group: "Matches", label: f.title, hint: f.competition, run: () => router.push(`/booth/${f.sport}/${f.id}`) })),
    ];
  }, [store, fixture, sound, aiWording, router]);

  const q = fold(query.trim());
  const results = q ? commands.filter((c) => fold(`${c.label} ${c.group} ${c.hint ?? ""}`).includes(q)) : commands;
  const current = Math.min(active, Math.max(0, results.length - 1));

  const run = (c: Command | undefined) => {
    if (!c) return;
    onClose();
    c.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((current + 1) % Math.max(1, results.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((current - 1 + results.length) % Math.max(1, results.length));
    } else if (e.key === "Tab") {
      // The input is the only stop in this dialog; keep focus inside it.
      e.preventDefault();
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(results[current]);
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center bg-glass/70 px-4 pt-[12vh]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Search commands"
        variants={fade}
        initial="initial"
        animate="enter"
        exit="exit"
        className="w-full max-w-lg overflow-hidden rounded-sm border border-hairline bg-rack shadow-2xl shadow-black/50"
      >
        <input
          ref={input}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder="Find a player, match or setting"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={results[current] ? `${listId}-${results[current].id}` : undefined}
          className="w-full border-b border-hairline bg-transparent px-4 py-3.5 text-base text-ink placeholder:text-ink-muted focus:outline-none"
        />
        <ul id={listId} role="listbox" aria-label="Commands" className="max-h-[50vh] overflow-auto py-1">
          {results.map((c, i) => (
            <li
              key={c.id}
              id={`${listId}-${c.id}`}
              role="option"
              aria-selected={i === current}
              onMouseMove={() => setActive(i)}
              onClick={() => run(c)}
              className="flex cursor-pointer items-baseline justify-between gap-4 px-4 py-2 text-sm aria-selected:bg-rack-2 aria-selected:shadow-[inset_2px_0_0_var(--accent)]"
            >
              <span className="text-ink">{c.label}</span>
              <span className="truncate text-xs text-ink-muted">{c.hint ?? c.group}</span>
            </li>
          ))}
          {results.length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-muted">Nothing matches “{query}”.</li>}
        </ul>
      </motion.div>
    </motion.div>
  );
}
