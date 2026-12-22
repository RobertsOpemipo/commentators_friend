# Spotter

**An AI co-pilot for sports commentators.** It doesn't commentate. It puts the right checked fact in front of you at the right second, in a motion-designed, keyboard-first booth. Football, basketball and UFC.

Live: https://spotter-seven-vert.vercel.app (every push to `main` redeploys)

![Landing page: a self-playing mini booth cycles through real moments from the three matches](docs/screenshots/landing.png)

**Showreel (45 s, with sound):** [docs/showreel.mp4](docs/showreel.mp4). Every fact in it is real output from the app's engines; the music is original. Source and rebuild steps are in [`showreel/`](showreel/brief.md).

[![Showreel poster: the 1966 hat-trick fact on a green field](docs/showreel-poster.png)](docs/showreel.mp4)

## What it does

- **Fact cards as the match unfolds.** Every event runs through rules written for its sport (streaks, records, droughts, runs, clutch moments). The ranker keeps the best three on screen, each with a countdown. Press `1` `2` `3` to use one, `X` to dismiss, `P` to pin, or swipe it away.
- **Milestones before they happen.** "Hat-trick watch", "one yellow from a red", "Golden State need a three to tie".
- **Spotting board** (`S`, or `/prep/<sport>/<match>`). Rosters and the fight card with numbers, positions, pre-match figures, storylines, pronunciations you can play, your own notes (kept in your browser), and a pulsing ring on anyone close to a milestone.
- **Mic listener** (`M`). Say a card out loud and it leaves the screen; topics you cover cool down. Speech is turned into text by the browser. Hidden where the browser can't do it.
- **Numbers never come from the AI.** Optional AI wording (Vercel AI Gateway) can reword a card; a guard rejects any rewrite whose numbers don't match the original exactly, and the template text stays.
- **⌘K** to jump to a player's next moment or another match. Momentum chart, event rail scrubber, replay at 1×–64×. Reduced motion is respected throughout.

![The booth mid-match: score bug, three ranked cards, xG momentum, event rail](docs/screenshots/booth.png)

![The spotting board open in the booth, with players on milestone watch](docs/screenshots/spotting-board.png)

## The matches

V1 replays three real matches, so the demo always works: the 2022 World Cup final (Argentina v France), Game 7 of the 2016 NBA Finals (Cavaliers at Warriors) and the UFC 205 main event (Alvarez v McGregor). The engine reads a match as a stream of events behind a `MatchSource` interface, so a live feed can plug in later.

Data: [StatsBomb Open Data](https://github.com/statsbomb/open-data), NBA play-by-play via [shufinskiy/nba_data](https://github.com/shufinskiy/nba_data), UFCStats via [Greco1899/scrape_ufc_stats](https://github.com/Greco1899/scrape_ufc_stats), plus curated public records. Fixtures are rebuilt by the scripts in `scripts/fixtures/`. No team logos or broadcast branding.

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm check      # lint, types, unit tests
pnpm e2e        # browser tests (builds first), also run with reduced motion
```

AI wording is optional. With no AI Gateway credentials the cards use their template text. On Vercel it signs in with the project's OIDC token; locally, set `AI_GATEWAY_API_KEY`. `GET /api/phrase?probe=1` reports whether it works.

## How it's built

Next.js 16 (App Router), React 19, TypeScript strict, Tailwind 4, Motion, Zustand, Zod, AI SDK 7, Vitest and Playwright.

```
src/stats-store     fixtures, schema, queries, spotting board
src/match-engine    replay source (play, pause, seek, speed)
src/trigger-engine  rules per sport, curated notes, milestone watch list
src/ranker          scoring, cooldowns, said topics
src/phraser         AI rewording and the numeric guard
src/mic-listener    speech hook and the said-phrase matcher
src/ui              booth, spotting board, motion and theme tokens
src/landing         the landing page's self-playing reel
```

Quality (Lighthouse, mobile preset): landing 95 performance / 100 accessibility, LCP 2.1 s. Booth 86–89 / 100 on mobile, 100 / 100 on desktop.

- [`spec/SPEC.md`](spec/SPEC.md): the V1 spec
- [`spec/DESIGN.md`](spec/DESIGN.md): type, colour, layout, motion
- [`spec/capability-map.md`](spec/capability-map.md): modules and build order
- [`tasks/todo.md`](tasks/todo.md): the build log
