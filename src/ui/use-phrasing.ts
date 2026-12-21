"use client";

import { useEffect, useState } from "react";
import type { Fact } from "@/stats-store";
import { templateFor, type Phrasing } from "@/phraser/templates";

/** After this, keep the template: a late swap would distract more than it helps (spec: ≤ 2.5 s). */
const BUDGET_MS = 2500;

/** Rewrites already fetched this session, by fixture and fact. null = template it is. */
const done = new Map<string, string | null>();
const pending = new Map<string, Promise<string | null>>();
/** Set when the server says there is no phraser here, so we stop asking. */
let unavailable = false;

function fetchRewrite(fixtureId: string, fact: Pick<Fact, "id" | "text">): Promise<string | null> {
  const key = `${fixtureId}\n${fact.id}\n${fact.text}`;
  if (done.has(key)) return Promise.resolve(done.get(key)!);
  let p = pending.get(key);
  if (!p) {
    p = fetch("/api/phrase", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fixtureId, factId: fact.id, text: fact.text }),
      signal: AbortSignal.timeout(BUDGET_MS),
    })
      .then(async (res) => {
        if (res.headers.get("x-phraser") === "off") unavailable = true;
        if (res.status !== 200) return null;
        const body: unknown = await res.json();
        return typeof body === "object" && body && "text" in body && typeof body.text === "string" ? body.text : null;
      })
      .catch(() => null)
      .then((text) => {
        done.set(key, text);
        pending.delete(key);
        return text;
      });
    pending.set(key, p);
  }
  return p;
}

/**
 * A card's words: the template at once, then the checked AI rewording if one arrives in time.
 * The server has already run the numeric guard; the template is the fallback for everything else.
 */
export function usePhrasing(fixtureId: string, factId: string, text: string, enabled: boolean): Phrasing {
  const key = `${fixtureId}\n${factId}\n${text}`;
  const [ai, setAi] = useState<{ key: string; text: string } | null>(() => {
    const cached = done.get(key);
    return cached ? { key, text: cached } : null;
  });

  useEffect(() => {
    if (!enabled || unavailable || done.has(key)) return;
    let live = true;
    fetchRewrite(fixtureId, { id: factId, text }).then((out) => {
      if (live && out) setAi({ key, text: out });
    });
    return () => {
      live = false;
    };
  }, [enabled, key, fixtureId, factId, text]);

  if (enabled && ai?.key === key) return { text: ai.text, by: "ai" };
  if (enabled && done.get(key)) return { text: done.get(key)!, by: "ai" };
  return templateFor({ text });
}
