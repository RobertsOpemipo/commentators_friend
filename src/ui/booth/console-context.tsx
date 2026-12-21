"use client";

import { createContext, useContext } from "react";
import { useStore } from "zustand";
import type { ConsoleState, ConsoleStore } from "../console-store";

export const ConsoleContext = createContext<ConsoleStore | null>(null);

/** Read from the booth's console store. Re-renders only when the selected value changes. */
export function useConsole<T>(selector: (s: ConsoleState) => T): T {
  const store = useContext(ConsoleContext);
  if (!store) throw new Error("useConsole must be used inside <ConsoleContext>");
  return useStore(store, selector);
}
