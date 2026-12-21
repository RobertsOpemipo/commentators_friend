We're building **Spotter** (repo: RobertsOpemipo/commentators_friend), an AI co-pilot for sports commentators (football, basketball, UFC). It's a portfolio project that could become a product. The approved spec is in `spec/SPEC.md` and the module order is in `spec/capability-map.md`. Read both first, and treat them as the source of truth.

**How to work**
- Use the spec-driven workflow: write `tasks/plan.md` and `tasks/todo.md` from the spec, show me the plan, and wait for my OK before writing code.
- Then build module by module in the capability-map order. After each module: run `pnpm test && pnpm typecheck`, commit, and tell me in 2–3 lines what now works.
- Aim for a clickable demo early: replay → fact cards on screen with template text, before any AI.
- Keep it simple: smallest code that meets the spec. Don't add dependencies outside the spec's stack without asking.

**Skills / plugins to use**
- `frontend-design`, `ui-ux-pro-max` and `impeccable`: set the visual direction ("broadcast control room", one accent per sport) before building UI, then audit and polish the console and landing.
- `dataviz`: for the momentum chart and stat tiles.
- `vercel:ai-sdk` + `vercel:ai-gateway`: for the phraser route (streaming, fast model, numbers guarded).
- `sound-studio`: only if I say yes to UI sounds. Short, subtle card/milestone cues.
- `vercel:deploy`: deploy a preview when the console works, production at the end.
- `code-review` / `ponytail-review`: review each module before moving on.
- At the end, `motion-showreel` to make a 30–60s portfolio video of the console in action.

**Non-negotiables**
- No number shown on screen may come from the LLM. Numbers come from the stats store, and the guard rejects any output whose numbers differ.
- Motion has a purpose, runs at 60fps, and respects `prefers-reduced-motion`.
- Keyboard-first console (shortcuts in the spec), with tap targets for everything.
- Works with no API key and no mic.
- No real team/league logos or broadcast branding.

My answers to the spec's open questions (defaults, change if you like): name = Spotter · replay matches = 2022 World Cup final (Argentina v France), 2016 NBA Finals Game 7 (Cavaliers v Warriors), UFC 205 main event (McGregor v Alvarez) · AI Gateway = yes · UI sounds = yes, off by default.

Start by reading the spec and proposing the plan.
