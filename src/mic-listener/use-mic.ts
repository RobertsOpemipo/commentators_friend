"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/** The browser's speech recognition (Chromium ships it prefixed). Typed loosely: it isn't in lib.dom. */
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const noop = () => () => {};

/**
 * Whether this browser can recognise speech: null while unknown (server render, before hydration),
 * so the booth can hold the mic button's space instead of shifting the layout when it appears.
 */
export function useMicSupported(): boolean | null {
  return useSyncExternalStore(noop, () => recognitionCtor() !== undefined, () => null);
}

export type MicStatus = "off" | "starting" | "listening" | "error";

/**
 * Listen while `on` is true and hand each finished phrase to `onPhrase`. Audio never leaves the
 * browser's own speech service; Spotter only sees the text. Recognition stops by itself after a
 * silence, so it is restarted for as long as the mic is meant to be on. If the user refuses the
 * permission, `onBlocked` runs once and nothing restarts.
 */
export function useMic(on: boolean, onPhrase: (text: string) => void, onBlocked: () => void): MicStatus {
  const [status, setStatus] = useState<MicStatus>("off");
  const phrase = useRef(onPhrase);
  const blocked = useRef(onBlocked);
  useEffect(() => {
    phrase.current = onPhrase;
    blocked.current = onBlocked;
  });

  const [prevOn, setPrevOn] = useState(on);
  if (prevOn !== on) {
    setPrevOn(on);
    setStatus(on ? "starting" : "off");
  }

  useEffect(() => {
    const Ctor = recognitionCtor();
    if (!on || !Ctor) return;
    let live = true;
    const rec = new Ctor();
    rec.lang = "en-GB";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) phrase.current(r[0].transcript);
      }
    };
    rec.onstart = () => {
      if (live) setStatus("listening");
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        live = false;
        blocked.current();
      } else if (e.error !== "no-speech" && e.error !== "aborted") {
        setStatus("error");
      }
    };
    rec.onend = () => {
      if (!live) return;
      try {
        rec.start();
      } catch {
        setStatus("error");
      }
    };
    try {
      rec.start();
    } catch {
      queueMicrotask(() => setStatus("error"));
    }
    return () => {
      live = false;
      rec.onend = null;
      rec.abort();
    };
  }, [on]);

  return status;
}
