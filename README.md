# commentators_friend

**Spotter**: an AI co-pilot for sports commentators (football, basketball, UFC). It doesn't commentate. It surfaces the right checked fact at the right second, in a motion-designed, keyboard-first booth console.

Status: Phase 7 built: a mic listener (M) that moves cards you say to the Said log, on top of the spotting board (Phase 6). AI wording (Phase 5) is built but needs AI Gateway credit to switch on. Live: https://spotter-seven-vert.vercel.app/booth (every push to `main` redeploys).

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # unit tests
pnpm e2e        # browser tests (builds first)
```

- [`spec/SPEC.md`](spec/SPEC.md): the V1 spec (features, motion design, stack, success criteria)
- [`spec/capability-map.md`](spec/capability-map.md): modules and build order
- [`spec/BUILD-PROMPT.md`](spec/BUILD-PROMPT.md): prompt to start the build in a Claude Code session
