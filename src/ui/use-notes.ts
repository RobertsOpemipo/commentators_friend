"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

/** A commentator's own notes for one match: a free-text pad, plus one line per player. */
export type Notes = { match: string; players: Record<string, string> };

const EMPTY: Notes = { match: "", players: {} };
const key = (fixtureId: string) => `spotter:notes:${fixtureId}`;

/** Same-tab writes don't fire "storage", so notify our own subscribers too. */
const listeners = new Set<() => void>();
function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(fixtureId: string): string {
  try {
    return localStorage.getItem(key(fixtureId)) ?? "";
  } catch {
    return ""; // Storage blocked (private mode, settings): notes just won't persist.
  }
}

function parse(raw: string): Notes {
  if (!raw) return EMPTY;
  try {
    const v = JSON.parse(raw) as Partial<Notes>;
    return {
      match: typeof v.match === "string" ? v.match : "",
      players: v.players && typeof v.players === "object" ? (v.players as Record<string, string>) : {},
    };
  } catch {
    return EMPTY;
  }
}

/** Notes saved in this browser (localStorage). Nothing leaves the device. */
export function useNotes(fixtureId: string) {
  const raw = useSyncExternalStore(subscribe, () => read(fixtureId), () => "");
  const notes = useMemo(() => parse(raw), [raw]);

  const save = useCallback(
    (next: Notes) => {
      try {
        localStorage.setItem(key(fixtureId), JSON.stringify(next));
      } catch {
        return;
      }
      listeners.forEach((l) => l());
    },
    [fixtureId],
  );

  const setMatch = useCallback((match: string) => save({ ...parse(read(fixtureId)), match }), [save, fixtureId]);
  const setPlayer = useCallback(
    (id: string, text: string) => {
      const cur = parse(read(fixtureId));
      const players = { ...cur.players };
      if (text) players[id] = text;
      else delete players[id];
      save({ ...cur, players });
    },
    [save, fixtureId],
  );

  return { notes, setMatch, setPlayer };
}
