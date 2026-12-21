#!/usr/bin/env node
/**
 * Builds src/stats-store/fixtures/basketball/2016-finals-g7.json
 *
 * 1. MATCH RECORD, generated from official NBA play-by-play (stats.nba.com), as archived in
 *    https://github.com/shufinskiy/nba_data (nbastats_po_2015: 2015-16 playoffs). Game 0041500407.
 *    Made shots, assists, free throws, blocks, steals and foul trouble. Misses are dropped,
 *    but running 3-point attempts are kept on each made three.
 * 2. CURATED, hand-written below: names, pronunciations and widely reported storylines.
 *    The full-time box-score note is computed from the data, not typed.
 *
 * Run: node scripts/fixtures/basketball-2016-finals-g7.mjs
 * (Behind a proxy: NODE_USE_ENV_PROXY=1 node scripts/fixtures/basketball-2016-finals-g7.mjs)
 * Needs `tar` with xz support (macOS and Linux have it).
 */
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GAME_ID = "41500407";
const DATA = "https://raw.githubusercontent.com/shufinskiy/nba_data/main/datasets/nbastats_po_2015.tar.xz";
const OUT = new URL("../../src/stats-store/fixtures/basketball/2016-finals-g7.json", import.meta.url);
const HOME = "GSW"; // Game 7 was at Oracle Arena.
const EXPECTED_FINAL = { CLE: 93, GSW: 89 };

// ─── Layer 2: curated ───────────────────────────────────────────────────────────

/** NBA name → jersey number and position in the 2016 Finals, id, short name, pronunciation. Short names must be unique within the game. */
const PEOPLE = {
  "LeBron James": { no: 23, pos: "Small forward", id: "lebron-james", short: "LeBron", say: "luh-BRON" },
  "Kyrie Irving": { no: 2, pos: "Point guard", id: "kyrie-irving", short: "Kyrie", say: "KY-ree" },
  "Kevin Love": { no: 0, pos: "Power forward", id: "kevin-love", short: "Love" },
  "Tristan Thompson": { no: 13, pos: "Center", id: "tristan-thompson", short: "T. Thompson" },
  "JR Smith": { no: 5, pos: "Shooting guard", id: "jr-smith", name: "J.R. Smith", short: "J.R. Smith" },
  "Stephen Curry": { no: 30, pos: "Point guard", id: "stephen-curry", short: "Curry", say: "STEF-en KUR-ee" },
  "Klay Thompson": { no: 11, pos: "Shooting guard", id: "klay-thompson", short: "Klay" },
  "Draymond Green": { no: 23, pos: "Power forward", id: "draymond-green", short: "Draymond", say: "DRAY-mund" },
  "Andre Iguodala": { no: 9, pos: "Small forward", id: "andre-iguodala", short: "Iguodala", say: "ig-woh-DAH-luh" },
  "Festus Ezeli": { no: 31, pos: "Center", id: "festus-ezeli", short: "Ezeli", say: "eh-ZEL-ee" },
  "Harrison Barnes": { no: 40, pos: "Small forward", id: "harrison-barnes", short: "Barnes" },
  "Anderson Varejao": { no: 18, pos: "Center", id: "anderson-varejao", short: "Varejão", say: "vah-reh-ZHOW" },
  "Leandro Barbosa": { no: 19, pos: "Shooting guard", id: "leandro-barbosa", short: "Barbosa", say: "lee-AN-droh bar-BOH-sah" },
  "Marreese Speights": { no: 5, pos: "Center", id: "marreese-speights", short: "Speights", say: "mah-REES SPAYTS" },
  "Shaun Livingston": { no: 34, pos: "Point guard", id: "shaun-livingston", short: "Livingston" },
  "Iman Shumpert": { no: 4, pos: "Shooting guard", id: "iman-shumpert", short: "Shumpert", say: "ih-MAHN" },
  "Richard Jefferson": { no: 24, pos: "Small forward", id: "richard-jefferson", short: "Jefferson" },
  "Mo Williams": { no: 52, pos: "Point guard", id: "mo-williams", short: "Mo Williams" },
};

const NOTES = [
  { id: "gsw-73-9", text: "Golden State went 73–9 this season, the best regular-season record in NBA history.", tags: ["home"], interest: 0.8 },
  { id: "cle-3-1", text: "Cleveland trailed this series 3–1. No team has ever come back from 3–1 down in the NBA Finals.", tags: ["away"], interest: 0.9 },
  { id: "cle-drought", text: "Cleveland has not won a major professional sports title since 1964.", tags: ["away"], interest: 0.75 },
  { id: "curry-mvp", text: "Stephen Curry is the first unanimous MVP in NBA history.", tags: ["stephen-curry"], interest: 0.6 },
  { id: "first-3-1", text: "Cleveland are the first team to win the NBA Finals after trailing 3–1.", tags: ["away"], interest: 1, when: { type: "full_time" } },
  { id: "cle-52-years", text: "Cleveland's first major sports title since 1964 ends a 52-year wait.", tags: ["away"], interest: 0.9, when: { type: "full_time" } },
];

// ─── Layer 1: generated ─────────────────────────────────────────────────────────

const res = await fetch(DATA);
if (!res.ok) throw new Error(`download failed: HTTP ${res.status}`);
const dir = await mkdtemp(join(tmpdir(), "nba-"));
await writeFile(join(dir, "po.tar.xz"), Buffer.from(await res.arrayBuffer()));
execFileSync("tar", ["-xJf", join(dir, "po.tar.xz"), "-C", dir]);
const csv = await readFile(join(dir, "nbastats_po_2015.csv"), "utf8");

/** Minimal CSV parser: quoted fields with commas and doubled quotes. */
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
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

const rows = parseCsv(csv)
  .filter((r) => r.GAME_ID === GAME_ID)
  .sort((a, b) => Number(a.EVENTNUM) - Number(b.EVENTNUM));
if (rows.length < 400) throw new Error(`expected ~442 rows for game ${GAME_ID}, got ${rows.length}`);

const desc = (r) => `${r.HOMEDESCRIPTION} ${r.VISITORDESCRIPTION}`;
const sideOf = (abbr) => (abbr === HOME ? "home" : "away");
const secs = (pc) => { const [m, s] = pc.split(":").map(Number); return m * 60 + s; };
const clockOf = (r) => `Q${r.PERIOD} ${r.PCTIMESTRING}`;

// Participants: everyone who appears as player 1, 2 or 3.
// A starter appears in the 1st period before being subbed in. (Subs made between periods
// aren't logged, so anyone first seen after the 1st period came off the bench.)
const people = new Map(); // NBA name → participant
const subbedIn = new Set();
for (const r of rows) {
  if (r.EVENTMSGTYPE === "8" && !people.has(r.PLAYER2_NAME)) subbedIn.add(r.PLAYER2_NAME);
  if (r.PERIOD !== "1") for (const k of [1, 2, 3]) if (!people.has(r[`PLAYER${k}_NAME`])) subbedIn.add(r[`PLAYER${k}_NAME`]);
  for (const k of [1, 2, 3]) {
    const name = r[`PLAYER${k}_NAME`];
    const team = r[`PLAYER${k}_TEAM_ABBREVIATION`];
    if (!name || !team || people.has(name)) continue;
    const cur = PEOPLE[name];
    if (!cur) throw new Error(`add "${name}" to PEOPLE (needs a unique short name)`);
    people.set(name, {
      id: cur.id,
      name: cur.name ?? name,
      shortName: cur.short,
      side: sideOf(team),
      number: cur.no,
      position: cur.pos,
      starter: !subbedIn.has(name),
      ...(cur.say ? { pronunciation: cur.say } : {}),
      before: {},
    });
  }
}
const pid = (name) => people.get(name)?.id;

// Replay time: 12-minute periods back to back, 30 seconds between them.
const PERIOD = 12 * 60;
const BREAK = 30;
const tOf = (r) => (Number(r.PERIOD) - 1) * (PERIOD + BREAK) + (PERIOD - secs(r.PCTIMESTRING));

const out = [];
let n = 0;
const push = (r, type, fields) =>
  out.push({ id: `e${String(++n).padStart(3, "0")}-${type.replace(/_/g, "-")}`, t: tOf(r), clock: clockOf(r), type, ...fields });

// Running tallies the generator needs.
const threes = new Map(); // id → { made, att }
const box = new Map(); // id → { pts, reb, ast, blk, stl }
const stat = (id) => box.get(id) ?? (box.set(id, { pts: 0, reb: 0, ast: 0, blk: 0, stl: 0 }), box.get(id));
const score = { home: 0, away: 0 };
const consumed = new Set(); // free-throw rows already grouped

for (let i = 0; i < rows.length; i++) {
  const r = rows[i];
  const type = r.EVENTMSGTYPE;
  const side = sideOf(r.PLAYER1_TEAM_ABBREVIATION);
  const is3 = desc(r).includes("3PT");

  if (type === "12") {
    push(r, "tipoff", { detail: { period: Number(r.PERIOD) }, importance: r.PERIOD === "1" ? 2 : 1 });
  } else if (type === "13") {
    push(r, "period_end", { detail: { period: Number(r.PERIOD) }, importance: 2 });
    if (r.PERIOD === "4" && score.home !== score.away) push(r, "full_time", { detail: {}, importance: 3 });
  } else if (type === "1" || type === "2") {
    const id = pid(r.PLAYER1_NAME);
    if (is3) {
      const t3 = threes.get(id) ?? { made: 0, att: 0 };
      t3.att++;
      if (type === "1") t3.made++;
      threes.set(id, t3);
    }
    if (type === "1") {
      const points = is3 ? 3 : 2;
      score[side] += points;
      stat(id).pts += points;
      const assist = pid(r.PLAYER2_NAME);
      if (assist) stat(assist).ast++;
      const t3 = threes.get(id);
      push(r, is3 ? "made_3" : "made_2", {
        side, playerId: id, ...(assist ? { otherPlayerId: assist } : {}),
        detail: { points, ...(is3 ? { threesMade: t3.made, threesAttempted: t3.att } : {}) },
        importance: is3 ? 2 : 1,
      });
    } else if (r.PLAYER3_NAME) {
      // A blocked shot: the blocker is player 3.
      const blocker = pid(r.PLAYER3_NAME);
      stat(blocker).blk++;
      push(r, "block", { side: sideOf(r.PLAYER3_TEAM_ABBREVIATION), playerId: blocker, otherPlayerId: id, detail: {}, importance: 1 });
    }
  } else if (type === "3") {
    if (consumed.has(r.EVENTNUM)) continue;
    // Group a player's free throws at one clock time into one event. Timeouts and subs
    // can sit between the attempts (e.g. LeBron's 1 of 2 at 0:10 of Q4), so look past them.
    let made = 0, att = 0, last = r;
    for (let j = i; j < rows.length && rows[j].PERIOD === r.PERIOD && rows[j].PCTIMESTRING === r.PCTIMESTRING; j++) {
      const x = rows[j];
      if (x.EVENTMSGTYPE !== "3" || x.PLAYER1_NAME !== r.PLAYER1_NAME) continue;
      consumed.add(x.EVENTNUM);
      att++;
      if (!desc(x).includes("MISS")) made++;
      last = x;
    }
    if (made > 0) {
      score[side] += made;
      stat(pid(r.PLAYER1_NAME)).pts += made;
      push(last, "made_ft", { side, playerId: pid(r.PLAYER1_NAME), detail: { points: made, made, attempted: att }, importance: 1 });
    }
  } else if (type === "4" && pid(r.PLAYER1_NAME)) {
    stat(pid(r.PLAYER1_NAME)).reb++;
  } else if (type === "5" && r.PLAYER2_NAME) {
    const stealer = pid(r.PLAYER2_NAME);
    stat(stealer).stl++;
    push(r, "steal", { side: sideOf(r.PLAYER2_TEAM_ABBREVIATION), playerId: stealer, otherPlayerId: pid(r.PLAYER1_NAME), detail: {}, importance: 1 });
  } else if (type === "6") {
    const personal = Number(desc(r).match(/\(P(\d)/)?.[1] ?? 0);
    if (personal >= 4) push(r, "foul", { side, playerId: pid(r.PLAYER1_NAME), detail: { personal }, importance: personal >= 5 ? 2 : 1 });
  }
}

// The data must reproduce the real result.
const final = { [HOME]: score.home, CLE: score.away };
if (final.CLE !== EXPECTED_FINAL.CLE || final.GSW !== EXPECTED_FINAL.GSW) {
  throw new Error(`score check failed: got CLE ${final.CLE}, GSW ${final.GSW}`);
}

// Full-time box-score note, computed from the data.
const lebron = box.get("lebron-james");
const notes = [
  ...NOTES,
  {
    id: "lebron-triple-double",
    text: `LeBron James finishes with a triple-double: ${lebron.pts} points, ${lebron.reb} rebounds and ${lebron.ast} assists.`,
    tags: ["lebron-james"],
    interest: 0.95,
    when: { type: "full_time" },
  },
];

const fixture = {
  id: "2016-finals-g7",
  sport: "basketball",
  title: "Cavaliers at Warriors",
  competition: "NBA Finals 2016 · Game 7",
  date: "2016-06-19",
  venue: "Oracle Arena, Oakland",
  source: "NBA play-by-play (via shufinskiy/nba_data) + curated public records",
  sides: [
    { id: "home", name: "Golden State", shortName: "GSW" },
    { id: "away", name: "Cleveland", shortName: "CLE" },
  ],
  participants: [...people.values()],
  events: out,
  notes,
};

await mkdir(new URL(".", OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(fixture, null, 2) + "\n");
console.log(`wrote ${out.length} events, ${people.size} participants, ${notes.length} notes; final CLE ${final.CLE}–${final.GSW} GSW`);
