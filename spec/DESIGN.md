# Spotter design

The booth is a broadcast gallery, not a dashboard. A commentator glances at it mid-sentence, so it has one loud element and everything else stays quiet.

## The loud element: the score bug

Huge condensed digits that roll like an odometer when the score changes, with the sport's accent washing over the bug once. Behind it, faintly, the sport's own markings: a halfway line and centre circle, a basketball key, an octagon. Nothing else on the page competes with it.

## Type

One family, **Archivo**, loaded with its width axis.

| Voice | Setting | Used for |
|---|---|---|
| Condensed | `.condensed` (width 62%, tabular numbers) | Score, clock, team codes, card rank |
| Semi-condensed | `.semi-condensed` (width 80%, tabular numbers) | Buttons, timecodes, the wordmark, headings on the picker |
| Text | normal width | Card text, everything people read |

No monospace and no all-caps labels: in this world they read as generic. Labels are sentence case.

## Colour

Tokens live in `src/ui/theme.css`; Tailwind classes map to them (`bg-rack`, `text-ink-muted`, `bg-accent`…).

| Token | Hex | Role |
|---|---|---|
| glass | `#0a0e12` | Page: monitor glass |
| rack | `#121820` | Raised panels |
| rack-2 | `#18202a` | Hover, pressed |
| hairline | `#222b35` | Borders, rules |
| ink | `#e6eaee` | Primary text (14.7:1 on rack) |
| ink-muted | `#8a96a3` | Secondary text (5.9:1 on rack) |
| ink-faint | `#5a6572` | Marks only, never text (3:1) |

One accent per sport, set by `data-sport` on any element (the booth sets it on `<html>`):

| Sport | Accent | Text on accent |
|---|---|---|
| Football | `#2bd46a` pitch green | glass, 9.9:1 |
| Basketball | `#ff7a1a` court orange | glass, 7.4:1 |
| UFC | `#ff3b47` octagon red | glass, 5.5:1 |

`--accent` is a registered `@property`, so moving from one match to another blends the colour over 400 ms instead of snapping.

The accent is for interface chrome (the score bug edge, card rank slabs, countdowns, the tally light, focus rings). **Data uses its own colours**: the momentum chart uses a validated diverging pair, blue `#338ced` (home) and red `#eb6263` (away), with the side names always written in, so colour never carries meaning alone.

## Layout

```
Spotter │ Match title            Search ⌘K  Sounds  Change match  ● Replay
         Competition
┌─ score bug ───────────────────────────────┐ ┌─ momentum ─────────┐
│▌ ARG  3–3  FRA                      118'  │ │ ▲ ARG   ▼ FRA      │
└───────────────────────────────────────────┘ └────────────────────┘
┌──┬ card (lower-third) ─────────── Use Pin ✕┐  Latest events
│1 │ Mbappé completes a hat-trick…          │  118'  Goal · Mbappé
└──┴────────────────────── countdown ───────┘  …
┌──┬ … ──────────────────────────────────────┐  Said (2)
┌─ transport ───────────────────────────────┐  ▏Messi is the first…
│ Play  1× 4× 16× 64×  0:00 ┃┃│┃│││┃  2:29:20│
└───────────────────────────────────────────┘
```

Left-aligned throughout. On phones the side column drops below, card buttons sit under the text, and the transport sticks to the bottom of the screen.

The prep page (`/prep/<sport>/<match>`) is the same board at full width: two side panels (a fighter per panel for UFC), each row a shirt-number disc, name, position, the respelling with a play button, pre-match figures, and a note line. Storylines and a notes pad follow.

Cards are broadcast lower-thirds: an accent slab holds the 1/2/3 key (a real sequence: rank and shortcut), the text sits on a panel, and the countdown drains along the bottom.

## Motion

Presets live in `src/ui/motion.ts`; components never carry their own spring values. Everything is transform or opacity, and nothing in the console runs longer than 400 ms.

| Moment | Motion |
|---|---|
| New card | Springs in from the right; accent bar drains as a countdown |
| Card used | Hands its layout to the Said-log entry, so it flies to the log |
| Card dismissed or expired | Slides out left and the stack closes up. Swipe left also dismisses |
| Score change | Digits roll; the accent washes over the score bug once |
| Event rail | Every event sits on the scrubber, sized by importance; big moments take the accent once passed |
| Momentum | The step line grows with the replay |
| Match switch | Accent blends to the new sport's colour |
| Tally light | Lit while the replay runs |
| Mic (M) | The header dot pulses while listening; a card you say takes the same flight to the Said log as "Use", marked "(heard)" |
| Spotting board (S) | Panel springs in from the right; not modal, so booth shortcuts keep working |
| Milestone close | A soft accent ring pulses out from the player's shirt number (1.8 s loop, transform + opacity); a pulsing dot marks each "On watch" line |

Reduced motion: `MotionConfig reducedMotion="user"` drops transforms and keeps fades; the countdown, odometer roll, flash, accent blend and watch pulse are switched off in CSS (the ring stays, still). Every state change still shows.

Sounds (new card, milestone) are synthesised with Web Audio and **off by default**.
