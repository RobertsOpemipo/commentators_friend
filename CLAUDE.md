@AGENTS.md

# Spotter: rules for working in this repo

- **UI components: use daisyUI 5.** The owner asked on 2026-12-23 that all UI from now on uses daisyUI. Start every new control, panel or element from a daisyUI component class (`btn`, `kbd`, `badge`, `tooltip`, `toggle`, `modal`, `dropdown`, `tabs`, `progress`, `alert`, `menu`, `card`…), then add Tailwind utilities for layout. When you change an existing component, move it onto daisyUI as part of the change. The theme is `spotter` in `app/globals.css`; its accent follows the sport. Details: `spec/DESIGN.md`, "Components: daisyUI".
- Numbers never come from an LLM: they come from the stats store, and the numeric guard rejects any rewrite that changes one.
- Respect reduced motion in every animation.
- Before committing: `pnpm check` (lint, types, unit tests). For UI changes also run `pnpm e2e --trace off`.
- Push to `main`; every push deploys to production.
