"use client";

import { useEffect } from "react";
import type { ConsoleStore } from "./console-store";

/** Seconds of replay time that ← and → move. */
export const SCRUB_SECONDS = 60;

/** Booth keyboard shortcuts, as listed in the spec. */
export const SHORTCUTS = [
  { keys: "Space", label: "Play / pause" },
  { keys: "1 2 3", label: "Use card" },
  { keys: "X", label: "Dismiss top card" },
  { keys: "P", label: "Pin top card" },
  { keys: "← →", label: "Scrub 1 min" },
  { keys: "[ ]", label: "Speed" },
] as const;

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

export function useShortcuts(store: ConsoleStore) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      const s = store.getState();
      const actions: Record<string, () => void> = {
        " ": s.toggle,
        "1": () => s.takeCard(0),
        "2": () => s.takeCard(1),
        "3": () => s.takeCard(2),
        x: () => s.dismissCard(0),
        p: () => s.pinCard(0),
        ArrowLeft: () => s.scrub(-SCRUB_SECONDS),
        ArrowRight: () => s.scrub(SCRUB_SECONDS),
        "[": s.slower,
        "]": s.faster,
      };
      const action = actions[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (!action) return;
      // Stops Space from also clicking a focused button, and arrows from scrolling.
      e.preventDefault();
      action();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [store]);
}
