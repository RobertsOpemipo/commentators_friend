#!/usr/bin/env node
/**
 * Builds src/stats-store/fixtures/ufc/ufc-205-main-event.json
 *
 * 1. FIGHT RECORD, generated from UFCStats data as archived in
 *    https://github.com/Greco1899/scrape_ufc_stats: per-round knockdowns, significant strikes and
 *    takedowns, the result, the event, and each fighter's reach, stance and date of birth.
 *    UFCStats gives round totals, not timestamps: knockdowns are placed inside the right round
 *    and labelled with the round only ("R1"), never a made-up time. The finish time is exact.
 * 2. CURATED, hand-written below: pronunciations and widely reported storylines.
 * Clocks count up within a round, as UFC finish times do ("R2 3:04" = 3:04 into round 2).
 *
 * Run: node scripts/fixtures/ufc-205-main-event.mjs
 * (Behind a proxy: NODE_USE_ENV_PROXY=1 node scripts/fixtures/ufc-205-main-event.mjs)
 */
import { mkdir, writeFile } from "node:fs/promises";

const BASE = "https://raw.githubusercontent.com/Greco1899/scrape_ufc_stats/main";
const OUT = new URL("../../src/stats-store/fixtures/ufc/ufc-205-main-event.json", import.meta.url);
const EVENT = "UFC 205: Alvarez vs McGregor";
const BOUT = "Eddie Alvarez vs. Conor McGregor"; // red corner (champion) listed first
const ROUND_SECONDS = 5 * 60;
const BREAK = 30;

// ─── Layer 2: curated ───────────────────────────────────────────────────────────

const PEOPLE = {
  "Eddie Alvarez": { id: "eddie-alvarez", short: "Alvarez", say: "AL-vuh-rez" },
  "Conor McGregor": { id: "conor-mcgregor", short: "McGregor", say: "mac-GREG-er" },
};

const NOTES = [
  { id: "first-ny", text: "UFC 205 is the UFC's first event in New York, at Madison Square Garden.", tags: [], interest: 0.6 },
  {
    id: "champ-v-champ",
    text: "Alvarez defends the lightweight title. McGregor, the featherweight champion, moves up a division.",
    tags: ["eddie-alvarez", "conor-mcgregor"],
    interest: 0.75,
  },
  {
    id: "two-belts",
    text: "McGregor becomes the first fighter to hold two UFC titles at the same time.",
    tags: ["conor-mcgregor"],
    interest: 1,
    when: { type: "finish", playerId: "conor-mcgregor" },
  },
];

// ─── Layer 1: generated ─────────────────────────────────────────────────────────

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), r[i].trim()])));
}

const getCsv = async (name) => {
  const res = await fetch(`${BASE}/${name}`);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  return parseCsv(await res.text());
};

const [stats, results, events, tott] = await Promise.all([
  getCsv("ufc_fight_stats.csv"),
  getCsv("ufc_fight_results.csv"),
  getCsv("ufc_event_details.csv"),
  getCsv("ufc_fighter_tott.csv"),
]);

const result = results.find((r) => r.EVENT === EVENT && r.BOUT === BOUT);
const event = events.find((e) => e.EVENT === EVENT);
const rounds = stats.filter((r) => r.EVENT === EVENT && r.BOUT === BOUT);
if (!result || !event || rounds.length !== 4) throw new Error("fight not found, or unexpected number of round rows");

const [red, blue] = BOUT.split(" vs. ");
const corner = { [red]: "home", [blue]: "away" };
const [redOutcome, blueOutcome] = result.OUTCOME.split("/");
const winner = redOutcome === "W" ? red : blueOutcome === "W" ? blue : null;
const finishRound = Number(result.ROUND);
const [fm, fs] = result.TIME.split(":").map(Number);
const finishSeconds = fm * 60 + fs;
if (winner !== "Conor McGregor" || finishRound !== 2 || result.TIME !== "3:04") throw new Error("result check failed");

const date = new Date(event.DATE);
const isoDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const age = (dob) => {
  const b = new Date(dob);
  let a = date.getFullYear() - b.getFullYear();
  if (date < new Date(date.getFullYear(), b.getMonth(), b.getDate())) a--;
  return a;
};
const inches = (s) => Number(s.replace(/"/g, ""));

const participants = [red, blue].map((name) => {
  const t = tott.find((f) => f.FIGHTER === name);
  if (!t) throw new Error(`no measurements for ${name}`);
  const cur = PEOPLE[name];
  return {
    id: cur.id,
    name,
    shortName: cur.short,
    side: corner[name],
    position: t.STANCE,
    starter: true,
    pronunciation: cur.say,
    before: { reach: inches(t.REACH), age: age(t.DOB) },
  };
});
const id = (name) => PEOPLE[name].id;
const [redP, blueP] = participants;

// "18 of 57" → [18, 57]
const ofPair = (s) => s.split(" of ").map(Number);
function roundStats(n) {
  const get = (name) => rounds.find((r) => r.ROUND === `Round ${n}` && r.FIGHTER === name);
  const out = {};
  for (const [name, side] of [[red, "home"], [blue, "away"]]) {
    const r = get(name);
    const [sl, sa] = ofPair(r["SIG.STR."]);
    const [tl, ta] = ofPair(r.TD);
    Object.assign(out, {
      [`${side}Kd`]: Number(r.KD),
      [`${side}SigLanded`]: sl,
      [`${side}SigAttempted`]: sa,
      [`${side}TdLanded`]: tl,
      [`${side}TdAttempted`]: ta,
    });
  }
  return out;
}

const out = [];
let n = 0;
const push = (t, clock, type, fields) => out.push({ id: `e${String(++n).padStart(3, "0")}-${type.replace(/_/g, "-")}`, t, clock, type, ...fields });

for (let round = 1; round <= finishRound; round++) {
  const start = (round - 1) * (ROUND_SECONDS + BREAK);
  const length = round === finishRound ? finishSeconds : ROUND_SECONDS;
  const s = roundStats(round);
  push(start, `R${round} 0:00`, "round_start", { detail: { round }, importance: round === 1 ? 2 : 1 });

  // Knockdowns: placed evenly through the round (timing approximate, see header).
  for (const side of ["home", "away"]) {
    const count = s[`${side}Kd`];
    const scorer = side === "home" ? redP : blueP;
    const victim = side === "home" ? blueP : redP;
    for (let k = 1; k <= count; k++) {
      const at = start + Math.round((length * (k + 1)) / (count + 2));
      push(at, `R${round}`, "knockdown", { side, playerId: scorer.id, otherPlayerId: victim.id, detail: { round, approxTime: true }, importance: 3 });
    }
  }

  if (round === finishRound) {
    const method = result.METHOD;
    push(start + finishSeconds, `R${round} ${result.TIME}`, "finish", {
      side: corner[winner],
      playerId: id(winner),
      otherPlayerId: id(winner === red ? blue : red),
      detail: { round, time: result.TIME, method, how: result.DETAILS, elapsed: (round - 1) * ROUND_SECONDS + finishSeconds, ...s },
      importance: 3,
    });
  } else {
    push(start + ROUND_SECONDS, `R${round} 5:00`, "round_end", { detail: { round, ...s }, importance: 2 });
  }
}
out.sort((a, b) => a.t - b.t);

const reachGap = Math.abs(redP.before.reach - blueP.before.reach);
const longer = redP.before.reach > blueP.before.reach ? redP : blueP;
const shorter = longer === redP ? blueP : redP;
const notes = [
  ...NOTES,
  {
    id: "reach",
    text: `${longer.shortName} has a ${reachGap}-inch reach advantage: ${longer.before.reach} inches to ${shorter.before.reach}.`,
    tags: [longer.id],
    interest: 0.55,
  },
  {
    id: "stance-age",
    text: `${blueP.position} ${blueP.shortName}, ${blueP.before.age}, faces ${redP.position.toLowerCase()} ${redP.shortName}, ${redP.before.age}.`,
    tags: [blueP.id, redP.id],
    interest: 0.4,
  },
];

const fixture = {
  id: "ufc-205-main-event",
  sport: "ufc",
  title: "Alvarez v McGregor",
  competition: "UFC 205 · Lightweight title",
  date: isoDate,
  venue: "Madison Square Garden, New York",
  source: "UFCStats round totals (via Greco1899/scrape_ufc_stats; knockdown timing within a round is approximate) + curated public records",
  sides: [
    { id: "home", name: red, shortName: "ALV" },
    { id: "away", name: blue, shortName: "MCG" },
  ],
  participants,
  events: out,
  notes,
};

await mkdir(new URL(".", OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(fixture, null, 2) + "\n");
console.log(`wrote ${out.length} events; ${winner} by ${result.METHOD.trim()} R${finishRound} ${result.TIME}`);
