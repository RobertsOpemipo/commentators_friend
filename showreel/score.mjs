// score.mjs: original music for the Spotter reel, read off the same timeline as the picture.
// Direction: tight broadcast-sting feel at 128 BPM in a half-time groove, a D pedal under quartal and
// add9 colours (no Am–F–C–G), and a three-note motif (D–A–C) whose register follows the sport:
// mid for football, high for basketball, low for UFC. Arc: ticking intro → groove → thins out for
// the mic → breath → one full chord under "Spotter". No sound effects (user's choice).
import { DUR, BPM, T, b } from './timeline.js';
export { DUR };

export default function score(S) {
  S.tempo(BPM);
  S.space({ room: 0.6, damp: 0.35 });
  const drums = S.bus('drums', { gain: 0.85 });
  const bass = S.bus('bass', { gain: 0.52, duck: 0.35 });
  const pad = S.bus('pad', { gain: 0.34, reverb: 0.3, highpass: 200, duck: 0.3 });
  const lead = S.bus('lead', { gain: 0.5, reverb: 0.26, delay: 0.18 });
  const stab = S.bus('stab', { gain: 0.45, reverb: 0.3, highpass: 160 });

  const beats = Math.round(DUR / S.beat(1));
  const at = n => S.beat(n);
  const inS = (n, a, z) => at(n) >= a && at(n) < z;

  // Harmony: four bars over a D pedal, then repeat.
  const CH = [S.chord('D4', 'm9'), S.chord('G3', 'quartal'), S.chord('Bb3', 'maj7#11'), S.chord('C4', 'add9')];
  const ROOT = ['D2', 'D2', 'Bb1', 'C2'];

  for (let n = 0; n < beats; n++) {
    const t = at(n), bar = Math.floor(n / 4), k = n % 4;
    const intro = t < T.bug, mic = inS(n, T.mic, T.breath), breath = inS(n, T.breath, T.end), end = t >= T.end;
    const groove = t >= T.field1 && !mic && !breath && t < T.end + S.bar(2);

    // pad: one chord per bar, darker in the intro and the breath
    if (k === 0 && !breath && t < T.end) {
      pad.add(S.pad(CH[bar % 4], S.bar(1) * 0.98, { cutoff: intro ? 700 : mic ? 1100 : 1900, voices: 4, cents: 10 }), t);
    }
    // ticking hats from frame 0 (the wall of numbers), 16ths once the groove is in
    if (!breath && t < T.end + S.bar(2)) {
      const subs = groove ? 4 : 2;
      for (let s = 0; s < subs; s++) {
        const acc = s === 0 ? 0.42 : 0.22;
        drums.add(S.hat({ decay: 0.03, tone: 9000 }), t + S.beat(s / subs), { gain: intro ? acc * 0.7 : acc, pan: s % 2 ? 0.25 : -0.15 });
      }
    }
    // half-time groove: kick on 1 and the "and" of 2, snare on 3
    if (groove || (t >= T.bug && t < T.field1)) {
      if (k === 0) { drums.add(S.kick({ decay: 0.32, drive: 0.25 }), t, { gain: groove ? 0.8 : 0.55 }); S.duck(t, 0.6); }
      if (k === 1 && groove) { drums.add(S.kick({ decay: 0.25 }), t + S.beat(0.5), { gain: 0.5 }); S.duck(t + S.beat(0.5), 0.4); }
      if (k === 2 && groove) drums.add(S.snare({ decay: 0.16, snappy: 0.7 }), t, { gain: 0.55 });
    }
    if (mic && k === 0) { drums.add(S.kick({ decay: 0.3 }), t, { gain: 0.45 }); S.duck(t, 0.4); }
    if (mic && k === 2) drums.add(S.rim(), t, { gain: 0.35, pan: 0.2 });
    // bass: pulsing 8ths on the pedal once the score bug is up
    if (t >= T.bug && !breath && t < T.end + S.bar(2)) {
      for (const h of [0, 0.5]) {
        if (mic && h) continue;
        bass.add(S.bass(ROOT[bar % 4], S.beat(0.42), { cutoff: inS(n, T.field3, T.mic) ? 900 : 560, sub: 0.45, drive: inS(n, T.field3, T.mic) ? 0.35 : 0.1 }), t + S.beat(h), { gain: h ? 0.7 : 1 });
      }
    }
  }

  // The motif: D–A–C. Register follows the sport on screen.
  const motif = (t0, oct, inst = 'pluck', g = 0.8) => {
    ['D', 'A', 'C'].forEach((p, i) => {
      const note = `${p}${oct + (p === 'C' ? 1 : 0)}`, tt = t0 + S.beat(i * 0.5);
      if (inst === 'pluck') lead.add(S.pluck(note, S.beat(1.5), { bright: 0.62 }), tt, { gain: g });
      else if (inst === 'mallet') lead.add(S.mallet(note, S.beat(1.5), { material: 'vibes', bright: 0.6 }), tt, { gain: g });
      else lead.add(S.lead(note, S.beat(0.45), { wave: 'saw', cutoff: 1400 }), tt, { gain: g * 0.6 });
    });
  };
  motif(T.card, 4, 'mallet', 0.7);                       // the one card lands
  for (let n = 16; n < 24; n += 4) motif(at(n), 4);      // green field
  motif(at(32), 4, 'mallet', 0.6);                       // key 1
  motif(T.goal, 4, 'pluck', 0.9);                        // hat-trick
  for (let n = 52; n < 61; n += 4) motif(at(n), 5);      // basketball: up high
  for (let n = 61; n < 70; n += 4) motif(at(n + 0), 3, 'lead', 0.8); // UFC: low and hard
  motif(T.heard, 4, 'mallet', 0.6);                      // the mic clears the card

  // Accents that are part of the music: the goal and the end card.
  stab.add(S.pad(S.chord('D4', 'add9'), S.beat(1.5), { attack: 0.01, release: 0.5, cutoff: 3200, voices: 3 }), T.goal, { gain: 0.8 });

  // Breath: a filtered swell that stops half a beat before the drop.
  pad.add(S.pad(S.chord('A3', 'sus4'), T.end - T.breath - S.beat(0.5), { attack: 1.2, release: 0.05, cutoff: 900, voices: 4 }), T.breath, { gain: 0.6 });

  // The drop: one open D chord under "Spotter", the motif's last word, then a long tail.
  stab.add(S.pad(S.chord('D3', 'add9').concat(S.chord('A4', 'sus2')), DUR - T.end, { attack: 0.005, release: 2.5, cutoff: 3600, voices: 5, cents: 12 }), T.end, { gain: 1 });
  bass.add(S.sub('D1', S.bar(2), { harm: 0.25 }), T.end, { gain: 0.9 });
  drums.add(S.kick({ decay: 0.4, drive: 0.3 }), T.end, { gain: 0.9 });
  motif(T.end + S.beat(2), 5, 'mallet', 0.55);
  lead.add(S.mallet('D6', S.bar(3), { material: 'vibes', decay: 3 }), T.url, { gain: 0.35 });
}
