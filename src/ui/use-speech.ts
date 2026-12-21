"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** True once we know this browser can speak (Web Speech API). False on the server. */
export function useCanSpeak(): boolean {
  return useSyncExternalStore(
    noop,
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => false,
  );
}

/**
 * Say a respelling such as "em-bap-PAY" aloud. Hyphens become spaces and capitals become
 * lower case, so the voice reads syllables rather than spelling out letters.
 */
export function sayRespelling(respelling: string) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(respelling.replace(/-/g, " ").toLowerCase());
  u.lang = "en-GB";
  u.rate = 0.85;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
