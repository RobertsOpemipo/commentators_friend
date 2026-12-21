"use client";

import { useId } from "react";
import { figures, loadFixture, spottingBoard, type BoardSide, type Participant, type Sport } from "@/stats-store";
import type { WatchList } from "@/trigger-engine";
import { useNotes } from "../use-notes";
import { sayRespelling, useCanSpeak } from "../use-speech";

const GROUPS: Record<Sport, [string, string] | null> = {
  football: ["Starting XI", "Came on"],
  basketball: ["Starters", "Bench"],
  ufc: null,
};

type Props = {
  fixtureId: string;
  /** Live milestones from the booth. Omitted on the prep page (before the match). */
  watch?: WatchList;
  /** "page": full prep page with note fields. "panel": compact, read-only notes, for the booth. */
  mode: "page" | "panel";
};

/** Who is playing, how to say their names, what to watch for, and your own notes. */
export function SpottingBoard({ fixtureId, watch, mode }: Props) {
  const store = loadFixture(fixtureId);
  const board = spottingBoard(store);
  const sport = store.fixture.sport;
  const { notes, setMatch, setPlayer } = useNotes(fixtureId);
  const editable = mode === "page";
  const padId = useId();

  return (
    <div className={`flex flex-col ${editable ? "gap-10" : "gap-6"}`}>
      {watch && <OnWatch watch={watch} />}

      <div className={`grid gap-6 ${editable ? "md:grid-cols-2" : ""}`}>
        {board.sides.map((side) => (
          <SideColumn
            key={side.id}
            side={side}
            groups={GROUPS[sport]}
            watch={watch}
            notes={notes.players}
            onNote={editable ? setPlayer : undefined}
          />
        ))}
      </div>

      <section aria-labelledby={`${padId}-stories`}>
        <h2 id={`${padId}-stories`} className="mb-3 text-sm font-semibold">
          Storylines going in
        </h2>
        <ul className="flex flex-col gap-2">
          {board.storylines.map((n) => (
            <li key={n.id} className="border-l-2 border-accent/60 pl-3 text-pretty">
              {n.text}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-ink-muted">Source: {store.fixture.source}</p>
      </section>

      <section>
        <label htmlFor={`${padId}-pad`} className="mb-2 block text-sm font-semibold">
          Your notes
        </label>
        {editable ? (
          <>
            <textarea
              id={`${padId}-pad`}
              value={notes.match}
              onChange={(e) => setMatch(e.target.value)}
              rows={5}
              placeholder="Angles, stats you want to land, names to double-check…"
              className="w-full rounded-sm border border-hairline bg-rack p-3 text-sm placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
            <p className="mt-1 text-xs text-ink-muted">Saved in this browser as you type. Nothing is uploaded.</p>
          </>
        ) : (
          <p id={`${padId}-pad`} className="text-sm whitespace-pre-wrap text-ink-muted">
            {notes.match || "No notes yet. Add them on the prep page."}
          </p>
        )}
      </section>
    </div>
  );
}

/** Everything close to a milestone right now, at the top of the booth panel. */
function OnWatch({ watch }: { watch: WatchList }) {
  // A milestone about two players (a Golden Boot race) shows once.
  const seen = new Set<string>();
  const rows = [...watch]
    .flatMap(([id, list]) => list.map((w) => ({ id, ...w })))
    .filter((r) => !seen.has(r.factId) && Boolean(seen.add(r.factId)));
  return (
    <section aria-labelledby="on-watch-h" aria-live="polite">
      <h2 id="on-watch-h" className="mb-2 text-sm font-semibold">
        On watch <span className="font-normal text-ink-muted">({rows.length})</span>
      </h2>
      {rows.length === 0 ? (
        <p className="text-sm text-ink-muted">Nothing close yet. Players near a milestone get a pulsing ring.</p>
      ) : (
        <ul className="flex flex-col gap-1.5 text-sm" data-testid="on-watch">
          {rows.map((r) => (
            <li key={`${r.id}-${r.factId}`} className="flex items-baseline gap-2">
              <span aria-hidden className="watch-dot shrink-0" />
              <span>{r.text}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type SideProps = {
  side: BoardSide;
  groups: [string, string] | null;
  watch?: WatchList;
  notes: Record<string, string>;
  onNote?: (id: string, text: string) => void;
};

function SideColumn({ side, groups, watch, notes, onNote }: SideProps) {
  const sideWatch = watch?.get(side.id);
  const headId = useId();
  const groupList: [string | null, Participant[]][] = groups
    ? [
        [groups[0], side.starters],
        [groups[1], side.bench],
      ]
    : [[null, [...side.starters, ...side.bench]]];

  return (
    <section aria-labelledby={headId} className="rounded-sm border border-hairline bg-rack p-4">
      <h2 id={headId} className="flex items-baseline justify-between gap-3">
        <span className={`semi-condensed text-2xl font-extrabold ${sideWatch ? "watch-text" : ""}`}>{side.name}</span>
        <span aria-hidden className="condensed text-sm font-semibold text-ink-muted">{side.shortName}</span>
      </h2>
      {sideWatch?.map((w) => (
        <p key={w.factId} className="mt-1 flex items-baseline gap-2 text-sm text-accent">
          <span aria-hidden className="watch-dot shrink-0" />
          {w.text}
        </p>
      ))}
      {groupList.map(([label, people]) =>
        people.length === 0 ? null : (
          <div key={label ?? "all"} className="mt-4">
            {label && <h3 className="mb-1 text-xs font-semibold text-ink-muted">{label}</h3>}
            <ul className="flex flex-col">
              {people.map((p) => (
                <PlayerRow
                  key={p.id}
                  p={p}
                  watch={watch?.get(p.id)}
                  note={notes[p.id] ?? ""}
                  onNote={onNote}
                  named={side.starters.length + side.bench.length > 1}
                />
              ))}
            </ul>
          </div>
        ),
      )}
    </section>
  );
}

type RowProps = {
  p: Participant;
  watch?: readonly { text: string; factId: string }[];
  note: string;
  onNote?: (id: string, text: string) => void;
  /** False when the side is one person (a fighter): the side heading already names them. */
  named: boolean;
};

function PlayerRow({ p, watch, note, onNote, named }: RowProps) {
  const canSpeak = useCanSpeak();
  const figs = figures(p);
  const watched = Boolean(watch?.length);
  return (
    <li
      className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 border-b border-hairline/60 py-2.5 last:border-b-0"
      data-testid="board-player"
      data-watch={watched || undefined}
    >
      <span
        className={`semi-condensed relative mt-0.5 grid size-9 place-items-center rounded-full border text-sm font-bold ${
          watched ? "watch-ring border-accent text-accent" : "border-hairline text-ink"
        }`}
        aria-hidden={p.number === undefined}
      >
        {p.number ?? p.shortName.slice(0, 1)}
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          {named && <span className="font-semibold">{p.name}</span>}
          {p.position && <span className={named ? "text-xs text-ink-muted" : "text-sm text-ink-muted"}>{p.position}</span>}
        </div>
        {p.pronunciation && (
          <div className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-muted">
            <span>
              Say <span className="text-ink">{p.pronunciation}</span>
            </span>
            {canSpeak && (
              <button
                type="button"
                onClick={() => sayRespelling(p.pronunciation!)}
                aria-label={`Hear ${p.name}: ${p.pronunciation}`}
                className="grid size-7 place-items-center rounded-sm text-ink-muted transition-colors hover:bg-rack-2 hover:text-ink"
              >
                <SpeakerIcon />
              </button>
            )}
          </div>
        )}
        {figs.length > 0 && (
          <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs">
            {figs.map((f) => (
              <div key={f.label} className="flex gap-1.5">
                <dt className="text-ink-muted">{f.label}</dt>
                <dd className="condensed font-semibold">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {watch?.map((w) => (
          <p key={w.factId} className="mt-1 text-sm text-accent" data-testid="watch-text">
            {w.text}
          </p>
        ))}
        {onNote ? (
          <input
            value={note}
            onChange={(e) => onNote(p.id, e.target.value)}
            aria-label={`Your note on ${p.name}`}
            placeholder="Add a note"
            className="mt-0.5 w-full rounded-sm border border-transparent bg-transparent px-1.5 py-1 -ml-1.5 text-sm placeholder:text-ink-muted hover:border-hairline focus:border-accent focus:outline-none"
          />
        ) : note ? (
          <p className="mt-1 text-sm text-ink-muted italic">{note}</p>
        ) : null}
      </div>
    </li>
  );
}

function SpeakerIcon() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8h3l4-3v10l-4-3H3z" />
      <path d="M13.5 7.5a3.5 3.5 0 0 1 0 5M15.5 5a7 7 0 0 1 0 10" />
    </svg>
  );
}
