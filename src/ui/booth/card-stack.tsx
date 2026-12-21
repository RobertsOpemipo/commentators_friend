"use client";

import { useContext, useState } from "react";
import type { Card } from "@/ranker";
import { ConsoleContext, useConsole } from "./console-context";

/** Up to 3 fact cards, best first. Keys 1–3 use them. */
export function CardStack() {
  const cards = useConsole((s) => s.ranker.visible);
  const playing = useConsole((s) => s.playing);

  return (
    <section aria-label="Suggested facts" className="flex flex-col gap-3">
      <ol aria-live="polite" className="flex min-h-[18rem] flex-col gap-3">
        {cards.map((card, i) => (
          <FactCard key={card.id} card={card} index={i} playing={playing} />
        ))}
        {cards.length === 0 && (
          <li className="grid min-h-[18rem] place-items-center rounded-xl border border-dashed border-white/10 text-sm text-white/40">
            Facts appear here as the match unfolds.
          </li>
        )}
      </ol>
    </section>
  );
}

function FactCard({ card, index, playing }: { card: Card; index: number; playing: boolean }) {
  const store = useContext(ConsoleContext)!;
  const { takeCard, pinCard, dismissCard } = store.getState();
  const life = card.expiresAt - card.shownAt;
  // If the card mounts after it was shown (e.g. remounted), start the countdown part-way through.
  const [elapsed] = useState(() => Math.max(0, store.getState().consoleMs - card.shownAt));

  return (
    <li
      data-testid="fact-card"
      className="relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] p-4 pr-3"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md bg-white/10 font-mono text-sm" aria-hidden>
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-lg leading-snug">{card.text}</p>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-white/40">
            {card.kind === "milestone" ? "Watch" : "Fact"}
            {card.pinned && " · Pinned"}
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          <CardButton label={`Use card ${index + 1}`} onClick={() => takeCard(index)}>
            Use
          </CardButton>
          <CardButton label={`${card.pinned ? "Unpin" : "Pin"} card ${index + 1}`} onClick={() => pinCard(index)} pressed={card.pinned}>
            {card.pinned ? "Unpin" : "Pin"}
          </CardButton>
          <CardButton label={`Dismiss card ${index + 1}`} onClick={() => dismissCard(index)}>
            ✕
          </CardButton>
        </div>
      </div>
      {!card.pinned && (
        <div
          aria-hidden
          className="countdown absolute inset-x-0 bottom-0 h-0.5 origin-left bg-white/40"
          style={{
            animationDuration: `${life}ms`,
            animationDelay: `-${elapsed}ms`,
            animationPlayState: playing ? "running" : "paused",
          }}
        />
      )}
    </li>
  );
}

function CardButton({
  children,
  label,
  onClick,
  pressed,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className="min-h-9 min-w-9 rounded-md px-2 text-sm text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
    >
      {children}
    </button>
  );
}
