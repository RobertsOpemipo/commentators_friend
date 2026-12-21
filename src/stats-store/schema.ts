import { z } from "zod";

/**
 * Fixture schema: the on-disk shape of one replayable match.
 * Everything the console shows comes from a fixture, so it is validated
 * strictly when it loads and when the tests run.
 */

export const sportSchema = z.enum(["football", "basketball", "ufc"]);

export const sideIdSchema = z.enum(["home", "away"]);

const idSchema = z.string().regex(/^[a-z0-9-]+$/, "ids are kebab-case");

export const sideSchema = z.object({
  id: sideIdSchema,
  name: z.string(),
  shortName: z.string().max(4),
});

export const participantSchema = z.object({
  id: idSchema,
  name: z.string(),
  shortName: z.string(),
  side: sideIdSchema,
  number: z.number().int().nonnegative().optional(),
  position: z.string().optional(),
  starter: z.boolean().default(true),
  /** Plain-English respelling, e.g. "EN-tho fer-NAN-deth". */
  pronunciation: z.string().optional(),
  /** Pre-match figures that facts build on, e.g. { wcGoals: 11 }. */
  before: z.record(z.string(), z.number()).default({}),
});

export const eventTypesBySport = {
  football: [
    "kickoff",
    "period_end",
    "goal",
    "penalty_awarded",
    "penalty_missed",
    "yellow",
    "red",
    "sub",
    "big_chance",
    "save",
    "shootout_kick",
    "full_time",
  ],
  basketball: [
    "tipoff",
    "period_end",
    "made_2",
    "made_3",
    "made_ft",
    "block",
    "steal",
    "foul",
    "lead_change",
    "timeout",
    "full_time",
  ],
  ufc: [
    "round_start",
    "round_end",
    "knockdown",
    "sig_strikes",
    "takedown",
    "submission_attempt",
    "finish",
    "decision",
  ],
} as const;

export type Sport = z.infer<typeof sportSchema>;
export type EventType<S extends Sport = Sport> = (typeof eventTypesBySport)[S][number];

const allEventTypes = [
  ...eventTypesBySport.football,
  ...eventTypesBySport.basketball,
  ...eventTypesBySport.ufc,
] as const;

export const matchEventSchema = z.object({
  id: idSchema,
  /** Replay time in seconds from the start of the fixture. */
  t: z.number().nonnegative(),
  /** What the broadcast clock shows, e.g. "81'", "Q4 2:31", "R1 4:10". */
  clock: z.string(),
  type: z.enum(allEventTypes),
  side: sideIdSchema.optional(),
  playerId: idSchema.optional(),
  /** Assist provider, player coming on, player fouled, etc. Meaning depends on type. */
  otherPlayerId: idSchema.optional(),
  /** Small typed extras, e.g. { penalty: true }, { scored: false }. */
  detail: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({}),
  /** 1 = minor, 2 = notable, 3 = big moment. Drives marker size and ranking. */
  importance: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
});

/** When a story note fires. All given fields must match the event. */
export const noteWhenSchema = z.object({
  type: z.enum(allEventTypes),
  playerId: idSchema.optional(),
  side: sideIdSchema.optional(),
  /** Fires on the Nth event of this type by this player in the match. */
  nthForPlayer: z.number().int().positive().optional(),
});

/** A curated, sourced fact written by hand: records, firsts, storylines. */
export const storyNoteSchema = z.object({
  id: idSchema,
  text: z.string(),
  tags: z.array(idSchema).default([]),
  /** 0–1. How much a commentator would want this. */
  interest: z.number().min(0).max(1),
  /** Omitted = pre-match storyline (spotting board, kickoff). */
  when: noteWhenSchema.optional(),
});

export const fixtureSchema = z
  .object({
    id: idSchema,
    sport: sportSchema,
    title: z.string(),
    competition: z.string(),
    date: z.iso.date(),
    venue: z.string(),
    /** Where the facts came from, shown on every card. */
    source: z.string(),
    sides: z.tuple([sideSchema, sideSchema]),
    participants: z.array(participantSchema).min(2),
    events: z.array(matchEventSchema).min(1),
    notes: z.array(storyNoteSchema).default([]),
  })
  .superRefine((fx, ctx) => {
    const allowed = new Set<string>(eventTypesBySport[fx.sport]);
    const people = new Set(fx.participants.map((p) => p.id));
    const eventIds = new Set<string>();
    let lastT = -1;

    fx.events.forEach((e, i) => {
      const at = ["events", i];
      if (!allowed.has(e.type)) {
        ctx.addIssue({ code: "custom", path: [...at, "type"], message: `"${e.type}" is not a ${fx.sport} event` });
      }
      if (e.t < lastT) {
        ctx.addIssue({ code: "custom", path: [...at, "t"], message: "events must be in time order" });
      }
      lastT = e.t;
      if (eventIds.has(e.id)) {
        ctx.addIssue({ code: "custom", path: [...at, "id"], message: `duplicate event id "${e.id}"` });
      }
      eventIds.add(e.id);
      for (const key of ["playerId", "otherPlayerId"] as const) {
        const ref = e[key];
        if (ref && !people.has(ref)) {
          ctx.addIssue({ code: "custom", path: [...at, key], message: `unknown participant "${ref}"` });
        }
      }
    });

    fx.notes.forEach((n, i) => {
      const ref = n.when?.playerId;
      if (ref && !people.has(ref)) {
        ctx.addIssue({ code: "custom", path: ["notes", i, "when", "playerId"], message: `unknown participant "${ref}"` });
      }
      if (n.when && !allowed.has(n.when.type)) {
        ctx.addIssue({ code: "custom", path: ["notes", i, "when", "type"], message: `"${n.when.type}" is not a ${fx.sport} event` });
      }
    });
  });

export type Fixture = z.infer<typeof fixtureSchema>;
export type FixtureInput = z.input<typeof fixtureSchema>;
export type Participant = z.infer<typeof participantSchema>;
export type MatchEvent = z.infer<typeof matchEventSchema>;
export type StoryNote = z.infer<typeof storyNoteSchema>;
export type SideId = z.infer<typeof sideIdSchema>;
