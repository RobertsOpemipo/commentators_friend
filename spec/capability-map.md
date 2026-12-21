# Capability Map: Spotter — an AI co-pilot for sports commentators

Working name: **Spotter** (after the "spotting boards" commentators hand-make before every match).
Sports in V1: **Football (soccer), Basketball, UFC.**

| Module id | Responsibility | Depends on |
|---|---|---|
| `stats-store` | Typed, sport-specific fact data (players, teams, fighters, history, records). The single source of truth for every number shown. | — |
| `match-engine` | Plays a match as a live event stream. V1: replays curated historical matches at 1×/4×/16× speed. Exposes a `MatchSource` interface so a live API can plug in later. | `stats-store` |
| `trigger-engine` | Turns each event into fact candidates ("goal by X" → run these queries), plus milestone and watch alerts ("1 yellow from suspension"). Pure functions. | `stats-store`, `match-engine` |
| `ranker` | Scores how interesting each candidate is, removes duplicates, limits the rate (max 3 cards on screen), and skips anything already said. | `trigger-engine` |
| `phraser` | Optional LLM step: rewrites a fact into ≤15 broadcast-ready words. A guard rejects any output whose numbers don't match the source; a template is used instead. Works with no API key. | `ranker` |
| `booth-ui` | The live console: animated fact cards, scoreboard, event timeline, momentum chart, keyboard controls. | `match-engine`, `ranker`, `phraser` |
| `spotting-board` | Prep mode: auto-built roster/fight card with numbers, positions, form, storylines, pronunciation (spoken via browser text-to-speech), and personal notes. | `stats-store` |
| `mic-listener` | Optional: listens to the commentator through browser speech recognition, logs what was said, tells the ranker to skip facts already said and to favour the current topic. | `ranker` |
| `landing` | Portfolio landing page with motion: hero, a live demo loop, how it works, a short competitors section. | `booth-ui` |

**Build order:**
`stats-store` → `match-engine` → `trigger-engine` → `ranker` → `booth-ui` (template text) → `phraser` → `spotting-board` → `mic-listener` → `landing`

The order puts a working, clickable demo (replay → cards on screen) up by step 5, before any AI. Everything after that adds to it.
