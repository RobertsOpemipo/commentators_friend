"use client";

import { useEffect } from "react";
import type { ConsoleStore } from "./console-store";

/** Drives the console: one requestAnimationFrame loop for the whole booth. */
export function useReplayLoop(store: ConsoleStore) {
  useEffect(() => {
    let id = 0;
    const loop = (now: number) => {
      store.getState().frame(now);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [store]);
}
