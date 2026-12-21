"use client";

import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { useContext, useState } from "react";
import type { Card } from "@/ranker";
import { cardVariants, duration, spring, swipe } from "../motion";
import { usePhrasing } from "../use-phrasing";
import { ConsoleContext, useConsole } from "./console-context";

/** Shared between a card and its Said-log entry, so a used card flies to the log. */
export const cardLayoutId = (id: string) => `card-${id}`;

/** Up to 3 fact cards, best first. Keys 1–3 use them; swipe left to dismiss. */
export function CardStack() {
  const cards = useConsole((s) => s.ranker.visible);
  const said = useConsole((s) => s.ranker.said);
  const playing = useConsole((s) => s.playing);
  const saidIds = new Set(said.map((c) => c.id));

  return (
    <section aria-label="Suggested facts">
      <ol aria-live="polite" className="relative flex min-h-[19rem] flex-col gap-2">
        <AnimatePresence initial={false} mode="popLayout" custom={saidIds}>
          {cards.map((card, i) => (
            <FactCard key={card.id} card={card} index={i} playing={playing} />
          ))}
        </AnimatePresence>
        {cards.length === 0 && (
          <li className="absolute inset-0 grid place-items-center rounded-sm border border-dashed border-hairline text-sm text-ink-muted">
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
  const milestone = card.kind === "milestone";
  const fixtureId = useConsole((s) => s.store.fixture.id);
  const aiWording = useConsole((s) => s.aiWording);
  const words = usePhrasing(fixtureId, card.id, card.text, aiWording);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -swipe.distance || info.velocity.x < -swipe.velocity) {
      // Look the card up again: its position may have changed while it was dragged.
      const i = store.getState().ranker.visible.findIndex((c) => c.id === card.id);
      if (i >= 0) dismissCard(i);
    }
  };

  return (
    <motion.li
      layout="position"
      layoutId={cardLayoutId(card.id)}
      variants={cardVariants(card.id)}
      custom={new Set<string>()}
      initial="initial"
      animate="enter"
      exit="exit"
      transition={spring.layout}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0.7, right: 0.05 }}
      onDragEnd={onDragEnd}
      style={{ touchAction: "pan-y" }}
      data-testid="fact-card"
      className="relative flex overflow-hidden rounded-sm border border-hairline bg-rack"
    >
      <span
        aria-hidden
        className="condensed grid w-11 shrink-0 place-items-center bg-accent text-2xl font-extrabold text-on-accent sm:w-14 sm:text-3xl"
      >
        {index + 1}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-3 pr-2 pl-4 sm:flex-row sm:items-start sm:gap-3">
        <div className="min-w-0 flex-1">
          {milestone && <p className="mb-0.5 text-xs font-semibold text-accent">Coming up</p>}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={words.text}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: duration.slow } }}
              exit={{ opacity: 0, transition: { duration: duration.fast } }}
              data-testid="fact-text"
              className="text-lg leading-snug text-pretty sm:text-xl"
            >
              {words.text}
            </motion.p>
          </AnimatePresence>
          {words.by === "ai" && (
            <p className="mt-1 text-xs text-ink-muted" title="Reworded by AI. The numbers were checked against the original fact.">
              AI wording, numbers checked
            </p>
          )}
          {card.pinned && <p className="mt-1 text-xs text-ink-muted">Pinned: stays until you use or dismiss it</p>}
        </div>
        <div className="-ml-2.5 flex shrink-0 gap-0.5 sm:ml-0">
          <CardButton label={`Use card ${index + 1}`} onClick={() => takeCard(index)} primary>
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
          className="countdown absolute right-0 bottom-0 left-11 h-0.5 origin-left bg-accent sm:left-14"
          style={{
            animationDuration: `${life}ms`,
            animationDelay: `-${elapsed}ms`,
            animationPlayState: playing ? "running" : "paused",
          }}
        />
      )}
    </motion.li>
  );
}

function CardButton({
  children,
  label,
  onClick,
  pressed,
  primary,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  pressed?: boolean;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={`min-h-10 min-w-10 rounded-sm px-2.5 text-sm transition-colors hover:bg-rack-2 aria-pressed:bg-rack-2 aria-pressed:text-ink ${
        primary ? "font-semibold text-ink" : "text-ink-muted hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}
