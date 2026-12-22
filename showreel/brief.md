# Spotter showreel: brief

<role>
Motion designer and creative coder making a publishable 45-second product reel in code.
</role>

<inputs>
Subject: Spotter, an AI co-pilot for sports commentators (football, basketball, UFC). It spots the checked fact worth saying, at the second it matters.
Takeaway: "A stats feed gives you every number. Spotter gives you one."
Material: the Spotter app in this repo. Every fact on screen is real engine output, dumped to data/facts.json by the app's own rules (factsForEvent, buildReel) from the three real matches. Real screenshots of the app may be used for the "it's a real product" pull-back.
Spec: 45 s (±0.5 s) · landscape 16:9 · 1920×1080 · 30 fps.
Progress view: not requested; final workspace preview only.
Audience / platform: portfolio page, the repo README, LinkedIn and YouTube (inferred from "portfolio build"). Type sized to read on a phone.
Brand: glass #0a0e12, panel #121820, ink #e6eaee; accents football #2bd46a, basketball #ff7a1a, UFC #ff3b47. Font: Archivo variable (wdth 62–125, wght 100–900), fonts/Archivo.ttf, OFL.
BGM: AI composed (tier 1, score.mjs), original.
Sound effects: off (user's choice).
Voiceover: none.
</inputs>

<confirmations>
Requirements confirmed by the user on 2026-12-22 ("Yes please" to the summary): 45 s, 16:9, composed music, no effects, no voiceover, real app content, no team logos.
Style-frame choice: the user picked "Mix A and C" on 2026-12-22. A (broadcast gallery) carries the film; C's accent fields with giant cropped numbers appear at the hook's payoff (1966) and the sport switch (53, 2). Transition grammar between them: a card's accent strip opens into the full field, and the field folds back into a strip.
Final preview and export: the user approved export on 2026-12-22 ("Export the MP4"). Exported with `sh build.sh --subframes 2`; all technical checks pass (see qa/review_log.md). The editor workspace runs only inside the cloud container, which the user can't open, so the preview is a private claude.ai page running the same render(t) with the music (https://claude.ai/artifact/UW1GKU32jZBeQAECveRZ1W, version 1797939476-398d, 'First cut').
</confirmations>

<direction>
Reel Read:
  format: B, product promo, stretched to 45 s (three features instead of one).
  benchmark: Linear and Arc launch reels (learn: the real interface is the hero, one idea per beat, the camera pushes onto the exact control being used; don't copy: their gradients, glass, logos or music). Broadcast graphics packages from football coverage (learn: score bug grammar, lower-third card timing, accent per competition; don't copy: any channel's branding).
  structure:
    1. Every number vs one: a wall of real numbers collapses into the single card worth saying, then the booth builds around it. (chosen: it is the product's own positioning, and the collapse is a natural signature)
    2. One match in 45 seconds: the World Cup final's clock runs fast from 1' to penalties; cards land at the real moments. (strong, but only shows one sport)
    3. The commentator's hands: everything from the keyboard and mic side, keys and waveform drive each cut. (good for 15 s, too narrow for 45)
  style: A broadcast gallery (the app's design system) as the main system; C kinetic accent fields as the secondary, used only for three beats. A's rules win on any conflict.
  hook: frame 0, a dense wall of the match's real numbers is already moving.
  signature: ~2–3 s, the wall drains into one card; the card's countdown starts. Echoed at ~37.5 s when the three sports collapse into the end card.
  sound: tier-1 synth, 128 BPM, tight broadcast-sting feel: muted kick and side-sticked snare, a pulsing bass on the bar, a bright pluck motif that changes register with each sport (low for UFC, mid for football, high for basketball), a filtered breath at 37.5–39.4 s (bars 21) before the end-card drop at 39.4 s. No impact on every downbeat; no bell for the ending.
  forbidden: centred hero type; every element fading in together; purple/blue gradients or glow; fake HUD labels; invented numbers or features; team crests or broadcaster marks; a different typeface; middle-dot meta strings; bounce easing.

Directions offered (one key frame each, index.html?dir=a|b|c):
  A Broadcast gallery: the app's own world. Dark glass, condensed Archivo, one accent per sport, cards behave exactly as in the booth. Benchmark: a live match-gallery monitor. Signature: the number wall collapses into card 1. Music: tight, low-end, broadcast sting.
  B Matchday programme (swiss-editorial adapted): paper #eeebe3, ink, one deepened accent per sport, the spotting board set like a printed team sheet; a hand-drawn ring marks the player on watch. Benchmark: printed matchday programmes and Swiss grid posters. Signature: the ring draws itself around #10 as the hat-trick arrives. Music: drier, plucked, more space.
  C Kinetic scoreline (custom, kinetic-brutalist base): full-bleed accent fields, the key number of each fact set enormous and cropped by the frame, the fact on a dark band. Hard cuts on the beat; the field colour switches per sport. Benchmark: sports-campaign type posters. Signature: 1966 fills the frame, then the band slams in. Music: driving, punchier.
</direction>

<structure>
Beat grid: 128 BPM, 24 bars (1 bar = 1.875 s), 45.0 s. (Shot list in timeline.js SHOTS once the style is chosen.)
| Bars | Section | Picture |
|---|---|---|
| 1–2 | Hook | Wall of real numbers; it drains into one card (World Cup final, 118', 3–3). |
| 3–4 | One | "Spotter gives you one." Score bug and source line settle around the card. |
| 5–8 | Booth | The other two cards stack in with countdowns; key 1 is pressed; the card flies to the Said log. |
| 9–12 | Watch | Spotting board, "Hat-trick watch: Mbappé has 2 goals.", ring pulses; 118' goal turns the watch into the fact. |
| 13–16 | Three sports | Accelerating switch: football → basketball (Kyrie, 53 s left) → UFC (knockdowns); accent changes each time. |
| 17–19 | Mic | A spoken line appears word by word; the matching card clears, marked "heard". |
| 19.5–20 | Breath | Everything empties to one accent line. |
| 21–24 | End card | Spotter, "The stat worth saying, the second it matters.", spotter-seven-vert.vercel.app; hold. |
Ending: end card hold, not a loop.
</structure>

<build>
Single index.html, DOM for type (best text rendering), driven only by render(t). Timeline in timeline.js; music from score.mjs reading the same timeline. Export at the confirmed spec after preview approval.
</build>

<gotchas>
Font is a variable TTF with a width axis: always set font-stretch explicitly. Keep each caption on screen for letters/15 + 1.5 s. Card text up to ~70 characters: check it fits at 58 px.
</gotchas>
