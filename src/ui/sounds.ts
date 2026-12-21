/**
 * UI sounds, synthesised with Web Audio so there are no files to ship.
 * Short and quiet: a soft tick for a new card, two rising notes for a milestone.
 */
let ctx: AudioContext | null = null;

function blip(freq: number, at: number, length = 0.08, gain = 0.05) {
  ctx ??= new AudioContext();
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.02);
}

export function playCardSound(kind: "fact" | "milestone") {
  if (typeof window === "undefined") return;
  if (kind === "milestone") {
    blip(660, 0);
    blip(990, 0.09);
  } else {
    blip(880, 0, 0.06, 0.035);
  }
}
