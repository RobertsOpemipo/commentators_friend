# Review log: Spotter showreel

## Preview and export
- 2026-12-22: first cut shown on a private claude.ai preview page (same render(t), music as MP3), version 1797939476-398d.
- 2026-12-22: the user replied "Export the MP4". No audio edits were made, so the export used `sh build.sh --subframes 2` (1920x1080, 30 fps, AUDIO=synth).

## Changes between the preview and the export
1. Copy swaps (score bug clock, Said counts, key flash, On-watch count, heard words, matched note) follow the output frame time, not the motion-blur subframe, so no frame shows two texts blended. Checked with a strip at 22.8–23.2 s.
2. First export failed "no black frames" at 37.67–39.47 s: the breath shot was one 8 px line on near-black. The line is now an 80 px bar that thins as it breathes, and the end-card bars start 44 px tall and settle to 8 px.
3. Second export failed at 39.40–39.47 s: the line hid on the drop before the new bars appeared. The line now fades over 0.12 s after the first bar starts.
4. The end-card split (one bar into three) looked messy mid-motion; replaced by a staggered left-to-right grow. The wordmark mask now stops at the bars, so letters never cross them.
5. The giant numbers (1966, 53, 2) drift-zoom slowly (1.6% a second) so the fields aren't frozen.
6. Hold declared from beat 88 (41.25 s) to the end: the tagline and link stay still to be read.

## Technical checks (inspect.mjs qa, final run)
All PASS: decodes (1350 frames), 1920x1080, 30 fps, 45.000 s, frame count, audio track, no black frames, −14.2 LUFS, true peak −1.3 dBTP. Determinism: 6 frames match across render orders.

## Review notes (judgement, not pass/fail)
- Frozen spans not declared as holds: 12.8–13.7, 16.1–17.7, 19.8–21.7 s. These are reading time in the booth and on the board; only the countdown bars and the watch ring move. Kept on purpose: the cards carry the most text in the film.
- Text flagged as cut or bleeding: the hook's wall of numbers (deliberate), the giant numbers (deliberate bleed), and band text sliding in through the edge for under a second at each field entrance. No text is cut while it is meant to be read.
- Flash frames: none. Sudden jumps are at the whip zoom (7.2 s), the field cuts (7.5, 24.7, 28.6 s) and the drop (39.5 s), all intended.
- Phone sheet: card text (42 px on 1080) is small but readable on a phone held sideways; the board's player list is the smallest text and is secondary.
- Not verified by me: how the music sounds. Loudness, peaks and the drop dip were measured; listening is the user's call.

## Worst three remaining issues
1. (Eased 2026-12-22 at the user's request: booth card text 42→54 px, cards 140→168 px tall; the 3-line Golden Boot card on the board shot is 50 px on a 204 px card. Re-exported, all checks pass.) The booth shots are still text-dense for a 45 s reel.
2. (Fixed 2026-12-22 at the user's request: board names 32→44 px, positions 22→28 px, re-exported, all checks pass.)
3. The wall of numbers has a few tokens touching each other.

## User feedback
- 2026-12-22: "I love the sound on the show reel. It's perfect." Keep score.mjs as it is.
- 2026-12-22: the user picked logo idea 2, "Scoreboard S" (docs/logo-ideas). The mark is now in the booth headers, and on the end card it builds segment by segment: green, orange and red on the bars' stagger, then the two joins. Fixed on the way: the wordmark's mask had been clipping the tops of the letters. Re-exported; all checks pass.
