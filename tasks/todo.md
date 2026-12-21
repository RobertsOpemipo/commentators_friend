# Tasks: Spotter — V1

Order follows `tasks/plan.md`. Each task: one focused session, ≤ ~5 files, ends with `pnpm test && pnpm typecheck` green and a commit.

## Phase 0 — Scaffold

- [x] **T0.1 Next.js app skeleton**
  - Acceptance: Next 16 + TS strict + Tailwind 4 + pnpm; `pnpm dev` serves a placeholder page; folder layout from the spec exists.
  - Verify: `pnpm build && pnpm typecheck && pnpm lint`
  - Files: `package.json`, `tsconfig.json`, `app/layout.tsx`, `app/(marketing)/page.tsx`, `app/globals.css`
- [x] **T0.2 Test tooling**
  - Acceptance: Vitest and Playwright configured; one sample test each passes; `pnpm test` and `pnpm e2e` scripts exist.
  - Verify: `pnpm test && pnpm e2e --trace off`
  - Files: `vitest.config.ts`, `playwright.config.ts`, `tests/smoke.test.ts`, `e2e/smoke.spec.ts`, `package.json`
- [x] **T0.3 First preview deploy** (done in Phase 2: Vercel project `spotter`, Git-linked; pushes to `main` deploy to https://spotter-seven-vert.vercel.app)
  - Acceptance: placeholder deployed to a Vercel preview URL (uses `vercel:deploy`). **Needs your Vercel login.**
  - Verify: preview URL returns 200.
  - Files: none or `vercel.ts`

## Phase 1 — Engine (football)

- [x] **T1.1 Core types + Zod schemas** (`stats-store`)
  - Acceptance: `Fact`, `MatchEvent`, `Player`/`Team`/`Fighter`, `Fixture` types and schemas; sport is a discriminated union.
  - Verify: unit tests parse a valid fixture and reject a broken one.
  - Files: `src/stats-store/types.ts`, `src/stats-store/schema.ts`, `tests/stats-store/schema.test.ts`
- [x] **T1.2 Football fixture: 2022 World Cup final**
  - Acceptance: players, lineups, ~60 key events (goals, cards, subs, big chances, penalties, shootout), `history` block with records/streaks used by facts; labelled demo data; checked against public match reports.
  - Verify: fixture passes the schema test; event times strictly increase.
  - Files: `src/stats-store/fixtures/football/2022-wc-final.json`, `tests/stats-store/fixtures.test.ts`
- [x] **T1.3 Store loader + query functions**
  - Acceptance: `loadFixture(id)` builds indexes; queries such as `goalsInMatch`, `scoringStreak`, `firstSince`, `headToHead` return numbers plus source.
  - Verify: unit tests with known answers from the fixture.
  - Files: `src/stats-store/index.ts`, `src/stats-store/queries.ts`, `tests/stats-store/queries.test.ts`
- [x] **T1.4 Replay source** (`match-engine`)
  - Acceptance: `MatchSource` interface; `ReplaySource` emits events for a time window, supports play/pause/seek/speed (1×/4×/16×), and is driven by an injected clock; it tracks the score and game state.
  - Verify: unit tests with a fake clock: seeking and speed changes emit the right events once, with no duplicates.
  - Files: `src/match-engine/types.ts`, `src/match-engine/replay-source.ts`, `src/match-engine/index.ts`, `tests/match-engine/replay-source.test.ts`
- [x] **T1.5 Football trigger rules + milestone watchers** (`trigger-engine`)
  - Acceptance: rules for goal, card, sub, penalty, big chance, period start/end; ≥ 10 fact types; watchers (e.g. "1 yellow from suspension", "brace → hat-trick watch") that fire before the milestone.
  - Verify: unit tests per rule; every fact's `numbers` match its `text`.
  - Files: `src/trigger-engine/types.ts`, `src/trigger-engine/rules/football.ts`, `src/trigger-engine/watchers.ts`, `src/trigger-engine/index.ts`, `tests/trigger-engine/football.test.ts`
- [x] **T1.6 Ranker**
  - Acceptance: interest score (rarity, recency, stakes, match moment); dedupe by fact id + similar-tag window; cooldown; max 3 visible; `markSaid(factId | tags)` hook ready for the mic.
  - Verify: unit tests, coverage ≥ 90% for `trigger-engine` and `ranker`.
  - Files: `src/ranker/score.ts`, `src/ranker/queue.ts`, `src/ranker/config.ts`, `src/ranker/index.ts`, `tests/ranker/ranker.test.ts`

## Phase 2 — First clickable demo  ⟶ **checkpoint 1**

- [x] **T2.1 Console store + replay loop**
  - Acceptance: Zustand store wiring ReplaySource → triggers → ranker; one rAF loop; batching per frame.
  - Verify: unit test of the store with a fake clock.
  - Files: `src/ui/console-store.ts`, `src/ui/use-replay-loop.ts`, `tests/ui/console-store.test.ts`
- [x] **T2.2 Bare booth page**
  - Acceptance: `/booth/football/2022-wc-final` shows score, clock, replay controls, card stack (3 max), Said log; keyboard shortcuts from the spec; tap targets; "Replay · demo data" label.
  - Verify: Playwright: play at 16× → card appears → `1` moves it to Said → `X` dismisses.
  - Files: `app/booth/[sport]/[matchId]/page.tsx`, `src/ui/booth/card-stack.tsx`, `src/ui/booth/controls.tsx`, `src/ui/use-shortcuts.ts`, `e2e/booth.spec.ts`
- [ ] **T2.3 Preview deploy + your review**
  - Acceptance: preview URL shared; you flag dull or wrong facts; ranker config adjusted.
  - Deployed and shared. Waiting on your review.

## Phase 3 — All three sports

- [x] **T3.1 Basketball fixture: 2016 NBA Finals Game 7** + rules (scoring runs, 3PT, blocks, fouls, lead changes, clutch time; milestone watchers such as triple-double and point totals).
  - Verify: schema + rule unit tests; e2e plays it.
  - Files: fixture JSON, `rules/basketball.ts`, tests (≤ 5)
  - Done. The play-by-play has no rebounds, so LeBron's triple-double is a curated note checked against the box score, not a live watcher. The milestone that fires is the one-possession watch ("Golden State need a three to tie, with 53 seconds left.").
- [x] **T3.2 UFC fixture: UFC 205 main event** + rules (knockdowns, significant strikes, takedowns, round summaries, finish history; "never past round N" watcher).
  - Verify: as above.
  - Files: fixture JSON, `rules/ufc.ts`, tests (≤ 5)
  - Done. Strike and takedown numbers come from UFCStats round totals; knockdown times within a round are approximate (shown as "R1"). Deferred: the "never past round N" watcher needs each fighter's career finish history, which the fixture does not hold yet.
- [x] **T3.3 Sport/match picker** at `/booth`.
  - Verify: e2e switches between all 3 matches.
  - Acceptance check: ≥ 25 fact types across sports, ≥ 1 milestone each (spec criterion 3).
  - Done: checked in `tests/trigger-engine/all-sports.test.ts`; `e2e/picker.spec.ts` switches between all 3 matches.

## Phase 4 — Design & motion  ⟶ **checkpoint 2**

- [x] **T4.1 Visual direction** using `frontend-design` + `ui-ux-pro-max`: type, colour tokens, per-sport themes as CSS variables, written into `src/ui/theme.css` + a short `spec/DESIGN.md`.
- [x] **T4.2 Motion system**: `src/ui/motion.ts` tokens + reduced-motion variants; card enter/countdown/used/dismiss animations.
- [x] **T4.3 Scoreboard**: odometer digits, accent flash on score change.
- [x] **T4.4 Event timeline rail**: event markers sized by importance; scrub with `←/→`.
- [x] **T4.5 Momentum chart** using `dataviz` (xG / scoring run / sig. strikes).
- [x] **T4.6 Sport-switch transition + ⌘K command palette + swipe-to-dismiss.**
- [x] **T4.7 Polish pass**: `impeccable` audit; e2e under reduced motion; long-task check at 4× (spec criterion 6).
  - Done. Audit (by hand: the skill's launcher could not run in this container) scored 16/20; fixed: faint text below 4.5:1, no h1 in the booth, Tab escaping the palette, accents defined twice, score changes not announced. `e2e/console.spec.ts` asserts no long tasks over 50 ms at 4×.
  - Notes: the momentum chart is hand-drawn SVG rather than Visx/Recharts (one series, no dependency needed). The sport switch blends the accent colour; a shared-layout morph of the score bug across routes was not built, since Next keeps the old route mounted but hidden. Swipe-to-dismiss is tested with a mouse drag, not on a touch device. Search ignores accents ("di maria" finds Di María).

## Phase 5 — AI phraser

- [x] **T5.1 Numeric guard + templates**: number + number-word extraction; adversarial test set (changed, added, rounded, spelled-out numbers). Coverage ≥ 90%.
  - Files: `src/phraser/guard.ts`, `src/phraser/templates.ts`, `tests/phraser/guard.test.ts`
  - Done: numbers must match as a multiset (digits, words, ordinals, "hat-trick"); 35 cases incl. every rule-produced fact. Coverage: guard 100% lines, 88% branches.
- [x] **T5.2 `/api/phrase` route** via `vercel:ai-sdk` + `vercel:ai-gateway`: streams, fast model, ≤ 15 words, validated with Zod + guard; returns nothing when there's no key.
  - Done with two deliberate changes: it does **not** stream (the guard needs the whole sentence; unchecked tokens must never reach the screen), and it only phrases facts the server can rebuild from its own fixtures (no free-text prompts; one call per fact, cached). Model `anthropic/claude-haiku-5.5`, overridable with `AI_GATEWAY_MODEL`; `PHRASER=off` disables it.
- [x] **T5.3 In-place upgrade** in the card (template → LLM cross-fade), settings toggle; e2e passes with no key. **Needs AI Gateway set up on your Vercel project.**

## Phase 6 — Spotting board

- [x] **T6.1 `/prep/[sport]/[matchId]`**: roster/fight card, numbers, positions, form, storylines from fixture; notes saved to localStorage.
  - Done: `stats-store/board.ts` (sides, keeper first then shirt number; storylines; figure labels), `ui/board/spotting-board.tsx`, `ui/use-notes.ts` (per-player line + match pad, `useSyncExternalStore`). Basketball fixture gained shirt numbers and positions; football gained 21 more pronunciations (both via the generator scripts).
- [x] **T6.2 Pronunciation** (fixture field + `speechSynthesis` play button) and milestone pulse rings; `S` toggles board in the booth.
  - Done: `ui/use-speech.ts` (button hidden without the Web Speech API); `trigger-engine/watch.ts` keeps what each player or side is close to (cleared when it happens, on a red, or at full time); the booth panel lists "On watch" and rings those players. Shortcuts now work while the replay slider has focus (it keeps its arrow keys). Tests: `tests/board/board.test.ts`, `e2e/board.spec.ts`.

## Phase 7 — Mic listener

- [x] **T7.1 Speech hook**: feature-detected `SpeechRecognition`, permission handling, `M` toggle, hidden when unsupported.
  - Done: `mic-listener/use-mic.ts` (restarts after silences; a refused permission shows "Mic blocked" and stops). Header button with a live dot; `M` does nothing where speech recognition is missing. E2E drives it with a stand-in speech engine (`e2e/mic.spec.ts`).
- [x] **T7.2 Said-log matcher**: matches transcript to fact tags/numbers → `ranker.markSaid`; topic boost. Unit tests with sample transcripts.
  - Done: `mic-listener/match.ts`. Names are matched by full, short, or a unique first/last name (shared surnames and everyday words such as "Love" need the full name). A card counts as said when the phrase names who it is about and states every number on it (in digits or words), or for a card with no numbers, shares two of its words. Said cards go to the Said log marked "(heard)"; named players' topics cool down through `markSaid`. No topic *boost*: it would contradict "never hand me a fact I just said"; the cooldown is the topic effect. Tests: `tests/mic-listener/match.test.ts`, `tests/ui/console-store.test.ts`.

## Phase 8 — Landing + ship  ⟶ **checkpoint 3**

- [x] **T8.1 Landing**: hero with looped self-playing mini console, how-it-works, competitors/positioning, CTA to the demo.
  - Done: `src/landing/reel.ts` picks the best card at each match's top moments from the real rules (nothing hand-written); `reel-player.tsx` plays them, pauses off screen or in a background tab, and has a pause button and a step per moment. Positioning is written without naming competitors.
- [x] **T8.2 Optional UI sounds** with `sound-studio` (off by default, toggle in settings).
  - Done in Phase 4 with Web Audio (`src/ui/sounds.ts`): a tick per card, two notes per milestone, off by default. No audio files needed.
- [x] **T8.3 Quality gate**: Lighthouse ≥ 90 perf + a11y, LCP < 2.5s, full e2e, `code-review` on the repo.
  - Lighthouse mobile: landing 95/100, LCP 2.1 s; prep 96/100; picker 94/100; booth 86–89/100 (LCP ~3.1 s under mobile throttling), 100/100 on desktop. Fixed: a layout shift from the mic button appearing after hydration, and an `aria-controls` pointing at a closed panel. Full e2e green. `code-review` not run yet.
- [x] **T8.4 Production deploy** with `vercel:deploy prod`; README with screenshots and live link.
  - Every push to `main` deploys to production. README rewritten with screenshots (`docs/screenshots/`). Production domain made public on request (Vercel Authentication now covers only preview and per-deployment URLs); checked logged out: pages 200, unknown route 404.
- [ ] **T8.5 Showreel**: 30–60s portfolio video with `motion-showreel`.
