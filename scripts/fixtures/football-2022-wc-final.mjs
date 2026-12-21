#!/usr/bin/env node
/**
 * Builds src/stats-store/fixtures/football/2022-wc-final.json
 *
 * Two layers:
 *  1. MATCH RECORD, generated from StatsBomb Open Data (match 3869685): lineups, goals,
 *     assists, cards, subs, penalties, the big save, the shootout. Not edited by hand.
 *  2. CURATED, hand-written below: pre-match figures, records, storylines, pronunciations.
 *     Every entry here must be a widely reported public fact. When unsure, leave it out.
 *
 * Run: node scripts/fixtures/football-2022-wc-final.mjs
 * (Behind a proxy: NODE_USE_ENV_PROXY=1 node scripts/fixtures/football-2022-wc-final.mjs)
 *
 * Data: StatsBomb Open Data, https://github.com/statsbomb/open-data. Credit StatsBomb when shown.
 */
import { writeFile, mkdir } from "node:fs/promises";

const MATCH_ID = 3869685;
const BASE = "https://raw.githubusercontent.com/statsbomb/open-data/master/data";
const OUT = new URL("../../src/stats-store/fixtures/football/2022-wc-final.json", import.meta.url);

// ─── Layer 2: curated ───────────────────────────────────────────────────────────

/** StatsBomb full name → our id, display/short name, optional pronunciation and pre-match figures. */
const PEOPLE = {
  "Lionel Andrés Messi Cuccittini": {
    id: "lionel-messi", short: "Messi", say: "MESS-ee",
    // 6 World Cup goals before Qatar + 5 in Qatar before the final. 25 WC appearances before the final.
    before: { wcGoals: 11, tournamentGoals: 5, wcApps: 25 },
  },
  "Kylian Mbappé Lottin": {
    id: "kylian-mbappe", short: "Mbappé", say: "em-bap-PAY",
    // 4 goals in 2018 (1 in that final) + 5 in Qatar before the final.
    before: { wcGoals: 9, tournamentGoals: 5, finalGoals: 1 },
  },
  "Ángel Fabián Di María Hernández": { id: "angel-di-maria", short: "Di María", say: "dee mah-REE-ah" },
  "Damián Emiliano Martínez": { id: "emiliano-martinez", short: "E. Martínez", say: "mar-TEE-nes" },
  "Lautaro Javier Martínez": { id: "lautaro-martinez", short: "Lautaro", say: "law-TAR-oh" },
  "Enzo Fernandez": { id: "enzo-fernandez", name: "Enzo Fernández", short: "Enzo", say: "EN-so fer-NAN-des" },
  "Alexis Mac Allister": { id: "alexis-mac-allister", name: "Alexis Mac Allister", short: "Mac Allister", say: "mack AL-is-ter" },
  "Nicolás Hernán Otamendi": { id: "nicolas-otamendi", short: "Otamendi", say: "oh-tah-MEN-dee" },
  "Aurélien Djani Tchouaméni": { id: "aurelien-tchouameni", short: "Tchouaméni", say: "choo-ah-MEN-ee" },
  "Randal Kolo Muani": { id: "randal-kolo-muani", name: "Randal Kolo Muani", short: "Kolo Muani", say: "KOH-loh moo-AH-nee" },
  "Dayotchanculle Upamecano": { id: "dayot-upamecano", name: "Dayot Upamecano", short: "Upamecano", say: "oo-pah-meh-KAH-noh" },
  "Antoine Griezmann": { id: "antoine-griezmann", short: "Griezmann", say: "GREEZ-man" },
  "Rodrigo Javier De Paul": { id: "rodrigo-de-paul", short: "De Paul", say: "deh POWL" },
  "Hugo Lloris": { id: "hugo-lloris", short: "Lloris", say: "LOR-iss" },
  "Theo Bernard François Hernández": { id: "theo-hernandez", short: "Theo" },
};

/** More pronunciations, by our id, for players whose StatsBomb name has no entry above. */
const SAY = {
  "adrien-rabiot": "rah-BYOH",
  "olivier-giroud": "zhee-ROO",
  "jules-kounde": "koon-DAY",
  "ousmane-dembele": "oos-MAHN dem-beh-LAY",
  "raphael-varane": "vah-RAHN",
  "theo-hernandez": "TAY-oh er-NAN-dez",
  "marcus-thuram": "too-RAHM",
  "kingsley-coman": "koh-MAHN",
  "eduardo-camavinga": "kah-mah-VEEN-gah",
  "ibrahima-konate": "koh-nah-TAY",
  "youssouf-fofana": "foh-FAH-nah",
  "axel-disasi": "dee-SAH-see",
  "nicolas-tagliafico": "tah-lyah-FEE-koh",
  "cristian-romero": "roh-MEH-roh",
  "nahuel-molina": "nah-WELL moh-LEE-nah",
  "julian-alvarez": "hoo-LYAHN AHL-vah-res",
  "paulo-dybala": "dee-BAH-lah",
  "leandro-paredes": "pah-REH-des",
  "marcos-acuna": "ah-KOO-nyah",
  "gonzalo-montiel": "mon-TYEL",
  "german-pezzella": "peh-ZEH-lah",
};

const NOTES = [
  // Pre-match storylines (no `when`): spotting board + kickoff.
  { id: "arg-sixth-final", text: "Argentina's 6th World Cup final. They won in 1978 and 1986.", tags: ["home"], interest: 0.6 },
  { id: "fra-defending", text: "France are the defending champions, chasing back-to-back titles after 2018.", tags: ["away"], interest: 0.7 },
  { id: "messi-apps-record", text: "Messi makes his 26th World Cup appearance, a new record.", tags: ["lionel-messi"], interest: 0.85 },
  { id: "golden-boot-tie", text: "Messi and Mbappé start the final level on 5 goals each in the Golden Boot race.", tags: ["lionel-messi", "kylian-mbappe"], interest: 0.8 },
  { id: "di-maria-finals", text: "Di María scored in the 2021 Copa América final and the 2022 Finalissima.", tags: ["angel-di-maria"], interest: 0.6 },

  // Event-triggered records.
  {
    id: "messi-every-round", text: "Messi is the first player to score in the group stage, last 16, quarter-final, semi-final and final of one World Cup.",
    tags: ["lionel-messi"], interest: 0.95, when: { type: "goal", playerId: "lionel-messi", nthForPlayer: 1 },
  },
  {
    id: "di-maria-third-final", text: "Di María has now scored in 3 finals for Argentina in under 18 months.",
    tags: ["angel-di-maria"], interest: 0.75, when: { type: "goal", playerId: "angel-di-maria", nthForPlayer: 1 },
  },
  {
    id: "mbappe-hat-trick-1966", text: "The first hat-trick in a men's World Cup final since Geoff Hurst in 1966.",
    tags: ["kylian-mbappe"], interest: 1, when: { type: "goal", playerId: "kylian-mbappe", nthForPlayer: 3 },
  },
  {
    id: "mbappe-finals-record", text: "Mbappé now has 4 goals in World Cup finals, more than anyone in history.",
    tags: ["kylian-mbappe"], interest: 0.9, when: { type: "goal", playerId: "kylian-mbappe", nthForPlayer: 3 },
  },
];

// ─── Layer 1: generated ─────────────────────────────────────────────────────────

const getJson = async (path) => {
  const res = await fetch(`${BASE}/${path}`);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
};

const ascii = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const slug = (s) => ascii(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const [lineups, events] = await Promise.all([
  getJson(`lineups/${MATCH_ID}.json`),
  getJson(`events/${MATCH_ID}.json`),
]);

const HOME = "Argentina";
const sideOf = (teamName) => (teamName === HOME ? "home" : "away");

// Participants: everyone who played.
const people = new Map(); // StatsBomb name → participant
for (const team of lineups) {
  for (const p of team.lineup) {
    const pos = p.positions[0];
    if (!pos) continue; // unused sub
    const cur = PEOPLE[p.player_name] ?? {};
    const display = p.player_nickname ?? p.player_name;
    const id = cur.id ?? slug(display);
    const say = cur.say ?? SAY[id];
    const participant = {
      id,
      name: cur.name ?? display,
      shortName: cur.short ?? display.split(" ").at(-1),
      side: sideOf(team.team_name),
      number: p.jersey_number,
      position: pos.position,
      starter: pos.start_reason === "Starting XI",
      ...(say ? { pronunciation: say } : {}),
      before: cur.before ?? {},
    };
    people.set(p.player_name, participant);
  }
}
const pid = (e) => (e?.player ? people.get(e.player.name)?.id : undefined);

// Replay time: periods back to back, with a 30-second gap between them.
const PERIOD_START = { 1: 0, 2: 45 * 60, 3: 90 * 60, 4: 105 * 60, 5: 120 * 60 };
const BREAK = 30;
const periodEndRaw = {}; // period → last raw second
for (const e of events) {
  const raw = e.minute * 60 + e.second;
  periodEndRaw[e.period] = Math.max(periodEndRaw[e.period] ?? 0, raw);
}
const offset = {};
let acc = 0;
for (const p of [1, 2, 3, 4, 5]) {
  offset[p] = acc;
  acc += periodEndRaw[p] - PERIOD_START[p] + BREAK;
}
const tOf = (e) => offset[e.period] + (e.minute * 60 + e.second - PERIOD_START[e.period]);

const PERIOD_LEN_END = { 1: 45, 2: 90, 3: 105, 4: 120 };
const clockOf = (e) => {
  if (e.period === 5) return "Pens";
  const shown = e.minute + 1;
  const end = PERIOD_LEN_END[e.period];
  return shown > end ? `${end}+${shown - end}'` : `${shown}'`;
};
const PERIOD_END_CLOCK = { 1: "HT", 2: "90'", 3: "ET HT", 4: "120'", 5: "FT" };

const byId = new Map(events.map((e) => [e.id, e]));
const out = [];
let n = 0;
const push = (e, type, fields) => {
  out.push({ id: `e${String(++n).padStart(3, "0")}-${type.replace(/_/g, "-")}`, t: tOf(e), clock: clockOf(e), type, side: sideOf(e.team.name), ...fields });
};

for (const e of events) {
  const type = e.type.name;
  if (type === "Half Start" && e.team.name === HOME) {
    push(e, "kickoff", { clock: e.period === 5 ? "Pens" : clockOf(e), side: undefined, detail: { period: e.period }, importance: e.period === 1 || e.period === 5 ? 2 : 1 });
  } else if (type === "Half End" && e.team.name === HOME) {
    push(e, e.period === 5 ? "full_time" : "period_end", { clock: PERIOD_END_CLOCK[e.period], side: undefined, detail: { period: e.period }, importance: e.period === 5 ? 3 : 2 });
  } else if (type === "Shot") {
    const s = e.shot;
    const outcome = s.outcome.name;
    const assist = pid(byId.get(s.key_pass_id));
    if (e.period === 5) {
      push(e, "shootout_kick", { playerId: pid(e), detail: { scored: outcome === "Goal", outcome }, importance: 3 });
    } else if (outcome === "Goal") {
      push(e, "goal", { playerId: pid(e), ...(assist ? { otherPlayerId: assist } : {}), detail: { penalty: s.type.name === "Penalty", xg: Math.round(s.statsbomb_xg * 100) / 100 }, importance: 3 });
    } else if (s.statsbomb_xg >= 0.2) {
      const saved = outcome.startsWith("Saved");
      push(e, saved ? "save" : "big_chance", { playerId: pid(e), ...(assist ? { otherPlayerId: assist } : {}), detail: { outcome, xg: Math.round(s.statsbomb_xg * 100) / 100 }, importance: saved && e.period === 4 ? 3 : 2 });
    }
  } else if (type === "Substitution") {
    push(e, "sub", { playerId: people.get(e.substitution.replacement.name)?.id, otherPlayerId: pid(e), detail: { reason: e.substitution.outcome.name }, importance: 1 });
  } else {
    if (type === "Foul Committed" && e.foul_committed?.penalty) {
      // A handball penalty has no matching "Foul Won" event.
      const won = events.find((x) => x.type.name === "Foul Won" && x.foul_won?.penalty && x.minute === e.minute && x.second === e.second);
      const winner = e.team.name === HOME ? "away" : "home";
      push(e, "penalty_awarded", { side: winner, ...(won ? { playerId: pid(won) } : {}), otherPlayerId: pid(e), detail: { handball: !won }, importance: 2 });
    }
    const card = e.foul_committed?.card ?? e.bad_behaviour?.card;
    if (card) {
      const red = card.name !== "Yellow Card";
      // Booked after being substituted off (e.g. Giroud, 90+5').
      const subbedOff = events.some((x) => x.type.name === "Substitution" && x.player.name === e.player.name && x.index < e.index);
      push(e, red ? "red" : "yellow", { playerId: pid(e), detail: { offPitch: subbedOff }, importance: red ? 3 : 1 });
    }
  }
}

// Shootout kicks are logged by period 5 time; Martínez's shootout yellow lands among them, which is correct.
const fixture = {
  id: "2022-wc-final",
  sport: "football",
  title: "Argentina v France",
  competition: "FIFA World Cup 2022 · Final",
  date: "2022-12-18",
  venue: "Lusail Stadium, Lusail",
  source: "StatsBomb Open Data (match 3869685) + curated public records",
  sides: [
    { id: "home", name: "Argentina", shortName: "ARG" },
    { id: "away", name: "France", shortName: "FRA" },
  ],
  participants: [...people.values()],
  events: out.map(({ side, ...rest }) => (side ? { ...rest, side } : rest)),
  notes: NOTES,
};

await mkdir(new URL(".", OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(fixture, null, 2) + "\n");
console.log(`wrote ${fixture.events.length} events, ${fixture.participants.length} participants, ${NOTES.length} notes`);
