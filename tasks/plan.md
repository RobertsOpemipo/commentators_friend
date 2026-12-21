# Plan: Spotter — V1

Implements `spec/SPEC.md` (approved 2026-12-21) in the order set by `spec/capability-map.md`.
The task list with acceptance checks is in `tasks/todo.md`.

## Pinned versions (checked 2026-12-21)

| Package | Version | Note |
|---|---|---|
| next | 16.5.x | App Router; read `node_modules/next/dist/docs/` before Next-specific code |
| ai | 7.1.x | AI SDK 7, ESM, Node ≥ 22 |
| motion | 15.x | import from `motion/react` |
| Node | ≥ 22 | **Spec correction:** spec said 24+. The container runs 22 and every dependency supports it. Vercel builds on its default (26). |

Other dependencies: tailwindcss 4, zustand, zod, vitest, @playwright/test, a chart library (Visx or Recharts, chosen in Phase 4). All are already in the spec's stack.

## Approach

**Vertical slice first, then widen.** Phases 1–3 build the full pipeline (fixture → replay → trigger → ranker → card on screen) for **football only**, with plain styling. That proves the architecture with the least code. Then basketball and UFC are mostly data plus rules. Design polish, AI, prep, mic and landing come after that.

```
Phase 0  Scaffold            repo runs, tests run, deploy works
Phase 1  Engine (football)   stats-store → match-engine → trigger-engine → ranker   (pure TS, fully tested)
Phase 2  First clickable demo  bare booth-ui: replay controls + cards + keyboard    ← checkpoint: you try it
Phase 3  All three sports    basketball + UFC fixtures and rules
Phase 4  Design & motion     visual direction, themes, motion system, scoreboard, timeline, chart  ← checkpoint
Phase 5  AI phraser          /api/phrase + numeric guard, template-first upgrade
Phase 6  Spotting board      prep page + pronunciation
Phase 7  Mic listener        speech hook + said-log
Phase 8  Landing + ship      hero demo loop, Lighthouse, prod deploy, showreel  ← final checkpoint
```

## Key design decisions

1. **One `Fact` shape for every sport** (from the spec's code style). Sport-specific logic lives only in `fixtures/<sport>` and `trigger-engine/rules/<sport>.ts`. The ranker, phraser and UI never branch on sport, except for theming.
2. **Facts are pre-computed where possible.** When a fixture loads, the stats store builds lookup indexes (e.g. goals per player per match). Triggers then do lookups, not scans, which keeps card latency well under 300ms.
3. **The replay clock is a pure function of `(startTime, speed, pausedAt)`.** It's driven by one `requestAnimationFrame` loop in the UI, so the engine stays testable with a fake clock.
4. **Template text first, LLM upgrade second.** Cards render with template text immediately. If the phraser is on, the text cross-fades to the LLM version once it passes the guard. No number ever comes from the LLM.
5. **The numeric guard** pulls every number out of the LLM output (digits, plus number words like "three" or "third") and requires it to equal the fact's `numbers` exactly. If the check fails, the template stays.
6. **Fixtures are hand-curated JSON, validated with Zod** when tests run, sourced from public match records and labelled as demo data. Facts about history (e.g. "first since March 2024") are entered as data in the fixture's `history` block, never generated.
7. **Motion tokens in `src/ui/motion.ts`** (springs, durations, reduced-motion variants). Components only reference those tokens.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Curating accurate fixtures for 3 matches takes a long time | Football fixture first (it proves the format). For the others, keep about 40–80 events per match, chosen for key moments, not every possession. |
| Facts turn out boring | The ranker's weights live in one config file. Phase 2 checkpoint: you play the replay and flag dull cards. |
| LLM changes a number | The guard plus template fallback. A test suite of adversarial outputs. |
| Animations drop frames at 16× replay | Animate only transform and opacity. Limit cards to 3. Batch events per animation frame. Check in Playwright with a long-task observer. |
| Web Speech API only exists in Chromium browsers | Detect support and hide the mic toggle elsewhere. The mic is optional by spec. |
| Real names and likenesses | Use text and initials only: no photos, logos or broadcast branding (spec boundary). |

## Can run in parallel

- After Phase 1: Phase 3 fixtures (data entry) can happen alongside Phase 2 UI.
- Phases 5, 6 and 7 are independent of each other once Phase 4 is done.

## Checkpoints with you

1. **After Phase 2:** play the bare football demo and judge which facts work. Cheap to change here.
2. **After Phase 4:** sign off on the look and motion before the extra features are built on top.
3. **After Phase 8:** final review before the production URL goes on your portfolio.
