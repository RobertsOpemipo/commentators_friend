# Spec: Spotter — V1

> An AI co-pilot for sports commentators. It doesn't commentate. It surfaces the right **checked** fact at the right second, with broadcast-grade motion design.

Status: **approved** (2026-12-21). Module boundaries and build order: see `spec/capability-map.md`.

---

## Assumptions (correct any of these before we build)

1. **Web app only**, desktop and tablet first (commentators use a laptop or iPad in the booth). It should look good on phones, but the phone layout isn't optimised.
2. **V1 runs on replays, not live feeds.** Free sports APIs either have no live play-by-play or limit requests too much (API-Football: ~100 requests/day; BALLDONTLIE's free tier: 5/min, with play-by-play on paid plans; no solid free UFC live feed). For a portfolio, a demo that **always works** beats a live one that fails during an interview. We'll ship 3 curated historical matches as JSON fixtures and design the `MatchSource` interface so a live adapter is a drop-in later.
3. **The fixtures use real historical facts** and are clearly labelled "Replay · demo data".
4. **AI is optional at runtime.** With no API key, cards use templates. With a key, the LLM phrases the facts through Vercel AI Gateway.
5. **No accounts or database in V1.** State lives in the browser (Zustand plus localStorage for notes and settings).
6. **Deploy target: Vercel.**

## Objective

**Who it's for:** anyone who commentates: pros, student broadcasters, streamers, Sunday-league and local-card commentators, and fans who just want to play commentator.

**Main user stories**
- As a commentator, when something happens (goal, 3-pointer, knockdown), a relevant checked fact appears within 1 second, so I have something to say without digging.
- As a commentator, I get warned before milestones happen ("2 points from 30", "1 yellow from suspension", "fighter has never been past round 3").
- As a commentator, I can prepare in minutes with an auto-built spotting board that includes pronunciations.
- As a commentator, I'm never handed a fact I just said (mic listener).
- As a commentator, I can control everything without a mouse: keyboard shortcuts or a single tap.
- As a recruiter or visitor, I can open the site and see it working within 5 seconds.

## Experience & motion design

Look: **"broadcast control room"**. Dark UI, condensed scoreboard type, high-contrast data, one accent colour per sport:
- Football: pitch green `#1DB954`-ish
- Basketball: court orange
- UFC: octagon red

Motion is part of how the product works, not decoration. Every animation has a job:

| Moment | Motion | Why |
|---|---|---|
| New fact card | Springs in from the right, then an accent bar drains as a countdown (time left before it auto-dismisses) | Draws the eye without a modal; shows how long the card stays |
| Card used / dismissed | Used: flies to the "Said" log. Dismissed: fades and collapses | Clear feedback without having to read anything |
| Score change | The digits roll like an odometer, the sport accent flashes once | Matches TV score bugs |
| Milestone approaching | Soft pulsing ring on the player in the spotting board | Something to watch, not an alarm |
| Event timeline | Events land on a scrolling rail; big moments get a bigger marker | Lets you see the flow of the match at a glance |
| Momentum chart | Live area chart (xG / scoring run / significant strikes) that animates as data comes in | Tells the story of the match |
| Sport switch | Shared-layout transition; accent colour and texture morph | Feels like one product, three skins |
| Landing hero | Looped, self-playing mini-console showing real cards appearing | The demo *is* the hero |

Rules: 60fps target, only transform/opacity animated, **`prefers-reduced-motion` fully respected** (cross-fades only), no animation longer than 400ms in the console (landing can be more expressive).

**Interaction (booth-first):**
- `Space` play/pause replay · `1` `2` `3` use card N · `X` dismiss top card · `P` pin card · `S` toggle spotting board · `M` toggle mic · `←/→` scrub · `[` `]` speed.
- Every card can be tapped. Swipe left to dismiss on tablet.
- Command palette (`⌘K`) to jump to a player, match or setting.
- Optional subtle UI sounds for new card and milestone (off by default).

## Tech Stack

- **Next.js (App Router, latest stable)**, TypeScript strict, React Server Components for landing, client components for the console.
- **Tailwind CSS** + CSS variables for per-sport theming.
- **daisyUI 5** (Tailwind plugin) as the component layer, with one custom theme, `spotter`, in `app/globals.css`. Use its components for all new UI (added 2026-12-23 at the owner's request).
- **Motion** (`motion/react`, formerly Framer Motion) for UI animation and layout transitions. **GSAP** only if the landing hero needs timeline work Motion can't do (ask first).
- **Zustand** for console state (one store, slices per module).
- **Visx or Recharts** for the momentum chart (choose by the `dataviz` skill's guidance).
- **AI SDK 7 + Vercel AI Gateway** for the phraser, with a fast, cheap model via `"provider/model"` string. The route returns the whole checked line rather than streaming tokens: the numeric guard needs the full sentence, and unchecked text must never reach the screen.
- **Web Speech API** (`SpeechRecognition`, `speechSynthesis`) for mic listener and pronunciations. Feature-detect it and hide it in unsupported browsers.
- **Zod** to validate fixture files and LLM output.
- **Vitest** (unit) + **Playwright** (e2e).
- Node ≥ 22 (Vercel builds on its default), pnpm.

## Commands

```
Install:  pnpm install
Dev:      pnpm dev
Build:    pnpm build
Test:     pnpm test            # vitest run
E2E:      pnpm e2e --trace off # playwright
Lint:     pnpm lint
Types:    pnpm typecheck       # tsc --noEmit
```

## Project Structure

```
app/
  (marketing)/page.tsx         → landing
  booth/[sport]/[matchId]/     → live console
  prep/[sport]/[matchId]/      → spotting board
  api/phrase/route.ts          → phraser endpoint (streams)
src/
  stats-store/                 → types, fixtures loader, query fns
    fixtures/{football,basketball,ufc}/*.json
  match-engine/                → MatchSource interface, ReplaySource
  trigger-engine/              → rules per sport, milestone watchers
  ranker/                      → scoring, dedupe, cooldown
  phraser/                     → prompt, numeric guard, templates
  mic-listener/                → speech hook, said-log matcher
  ui/                          → shared components, motion presets, themes
tests/                         → vitest, mirrors src/
e2e/                           → playwright
spec/                          → this spec + capability map
```

Module rule: a module imports only from modules it depends on in the capability map. `ui/` may import any module's public `index.ts`.

## Code Style

```ts
// trigger-engine/rules/football.ts
export const goalRules: Rule<FootballEvent> = {
  on: "goal",
  candidates: (event, store) => [
    scoringStreak(store, event.playerId),
    firstGoalSince(store, event.playerId),
    headToHeadRecord(store, event.teamId, event.opponentId),
  ].filter(isDefined),
};

// Every fact carries its numbers and its source, so the guard can check them.
type Fact = {
  id: string;
  text: string;            // template text, always valid without the LLM
  numbers: number[];       // every number in `text`
  source: string;          // "fixture:2022-wc-final" / "api-football"
  interest: number;        // 0–1, set by ranker
  tags: string[];          // player/team ids, for mic-topic matching
};
```

- Pure functions in engine modules. No React, no I/O.
- Named exports, kebab-case files, `camelCase` functions, `PascalCase` types.
- No `any`. Validate anything from outside (fixtures, LLM output) with Zod.
- Motion presets live in `ui/motion.ts`. Don't put one-off spring values in components.

## Testing Strategy

- **Unit (Vitest):** trigger rules per sport, ranker scoring/dedupe/cooldown, numeric guard (the most important test: an LLM output with a changed or invented number **must** be rejected), mic said-log matching.
- **E2E (Playwright):** load landing → open demo → replay at 16× → at least one card appears → press `1` → card moves to the Said log → toggle sport. Run with reduced motion too.
- **Coverage target:** 90%+ on `trigger-engine`, `ranker`, `phraser/guard`. UI isn't measured.

## Boundaries

- **Always:** keep numbers in the store, never in the LLM; run `pnpm test && pnpm typecheck` before each commit; respect reduced motion; label demo data.
- **Ask first:** adding dependencies beyond the stack above; adding a database or auth; using a paid data API; changing the capability map.
- **Never:** let the LLM invent or change a number; commit API keys; scrape sites whose terms forbid it; use team/league logos or real broadcast branding (trademarks); show a fact without its source.

## Success Criteria

1. Landing page loads with the live demo loop playing, **LCP < 2.5s**, Lighthouse ≥ 90 on performance and accessibility.
2. In replay, a fact card appears **≤ 300ms** after its event with templates, and **≤ 2.5s** with LLM phrasing (the template shows first, then upgrades in place).
3. All 3 sports have a playable replay with ≥ 25 distinct fact types between them and ≥ 1 milestone alert each.
4. **Zero** cards with a number that isn't in the source fact (guard test + e2e check).
5. Whole console usable with keyboard only. Every action also has a visible tap target.
6. Animations hold 60fps on a mid-range laptop (no long tasks > 50ms during replay at 4×).
7. Works with no API key and no mic permission.
8. Deployed to a public Vercel URL.

## Out of Scope (Deferred to V2+)

- Live data feeds (API-Football / Sportmonks / paid MMA feed): need paid plans.
- Computer vision event detection from video: big build of its own.
- Accounts, saved sessions, team sharing: no backend in V1.
- Producer view (second screen that pushes cards to the commentator): good V2 product feature.
- Mobile app and Stream Deck / foot-pedal hardware support.
- Multi-language and auto-translated pronunciations.
- Post-match auto-highlights and recap generation.

## Open Questions

1. **Product name:** keep "Spotter", or do you have one?
2. **Which 3 replay matches?** Suggestion: a famous football final, a well-known NBA playoff game, a memorable UFC title fight. Pick ones you know well, so you can tell whether the facts are interesting.
3. **LLM:** OK to use Vercel AI Gateway (needs a Vercel account; it has free credits)?
4. **Sounds:** do you want UI sound effects (off by default) in V1?
