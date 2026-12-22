// timeline.js: the single source of time for picture (index.html) and music (score.mjs).
export const BPM = 128;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
/** beat number → seconds */
export const b = n => n * BEAT;
export const revealOn = (hit, dur, reveal = 0) => hit - reveal * dur;

export const DUR = b(96); // 24 bars at 128 BPM = 45.0 s

// Key moments (seconds). Picture and music both read these.
export const T = {
  drain: b(4),        // the number wall starts draining into the card
  card: b(6),         // the one card lands
  bug: b(8),          // score bug + first caption
  zoom: b(15),        // push into "1966"
  field1: b(16),      // green field, giant 1966
  band1: b(17),       // band slams in
  booth: b(24),       // field folds into card 1's strip: the booth at 81'
  key: b(32),         // key 1 pressed, card flies to Said
  board: b(40),       // spotting board slides in, 108'
  goal: b(47),        // 118': hat-trick, watch clears
  hatCard: b(48),     // "Hat-trick for Mbappé!" lands
  field2: b(52),      // orange field, basketball
  band2: b(53),
  field3: b(61),      // red field, UFC
  band3: b(62),
  mic: b(70),         // field folds into the mic booth
  heard: b(75.5),     // transcript matches, card clears
  breath: b(80),      // everything collapses to one line
  end: b(84),         // drop: Spotter
  tag: b(86),
  url: b(87.5),
};

export const SHOTS = [
  { id: 'hook', t0: 0, t1: T.bug },
  { id: 'one', t0: T.bug, t1: T.field1 },
  { id: 'number', t0: T.field1, t1: T.booth },
  { id: 'booth', t0: T.booth, t1: T.board },
  { id: 'watch', t0: T.board, t1: T.field2 },
  { id: 'basketball', t0: T.field2, t1: T.field3 },
  { id: 'ufc', t0: T.field3, t1: T.mic },
  { id: 'mic', t0: T.mic, t1: T.breath },
  { id: 'breath', t0: T.breath, t1: T.end },
  { id: 'end', t0: T.end, t1: DUR },
];

// No sound effects in this film (user's choice). CUES stays for tools that read it.
export const CUES = [];

export const HOLDS = [[b(89), DUR]];
export const DROPS = [T.end];
