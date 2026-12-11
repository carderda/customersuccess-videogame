# customersuccess-videogame

A small customer-success game set in an invented edtech world. Watch a day pass in a living town (metro, regional, remote), open any school to step into each teacher's and admin's day by popping their thought bubbles, pin what you notice, then finish with a closing note, a to-do list, the gaps you found and the patterns worth sharing with the team.

**Live:** https://carderda.github.io/customersuccess-videogame/

## Architecture

```
          ┌──────────────── src/domain ────────────────┐
          │ types.ts   Account · Person · SchoolClass   │
          │            Fact (source, confidence) · Event│
          │ source.ts  Source: read-only interface      │
          └───────────────▲─────────────────────────────┘
                          │ implements (no write path; data is frozen)
   src/seed ──────────────┘   universe.ts: 6 schools, 12 teachers, 6 admins,
   (first Source)              201 anonymous students; patterns.ts: planted traits
                          │
          ┌───────────────┴──────── src/engine (pure functions, all tested) ────────────┐
          │ sweep.ts     town: one chapter per school, any order · lens groups, progress │
          │ town.ts      day clock: at school, on the way, home, working late, asleep    │
          │ moments.ts   3 day moments per role; choices branch                         │
          │ day.ts       one person's pass through their day                             │
          │ bubbles.ts   person + moment → bubbles (thought + cited facts, or a gap)    │
          │ noticing.ts  player's note first, then proposed shared traits per lens group │
          │ game.ts      whole-run state the screens drive: pins, closing note           │
          │ digest.ts    actions (risk × leverage) · gaps met · insights · markdown      │
          └───────────────▲──────────────────────────────────────────────────────────────┘
                          │
          src/ui  React screens: MapScreen (the town: clock, homes, schools, pins)
                  ⇄ ChapterPage (one school's comic page: rows = people, columns = moments)
                  → ClosingScreen (your note, then the game's suggestions) → DigestScreen
                  townLayout.ts: where schools and homes sit, square roads; mapArt.ts: the map
                  art.ts: pixel sprites, rooms, bubbles, facades, crests as SVG
```

- Students are never played: their facts are evidence in their teacher's and admin's bubbles ("14 of 20 ask the AI before me").
- Every thought cites at least one fact; missing facts become dashed "?" gap bubbles, which log themselves when tapped.
- Proposed shared traits stay hidden until the player has written their closing note.
- The map shows only schools and teacher/admin homes. A school with no hand-placed spot is placed automatically inside its own area.
- Nothing is written back to any profile. A real data adapter only has to implement `Source`.

## Data

No real data. See [docs/DATA.md](docs/DATA.md). Design mock-ups are in [docs/design](docs/design), and the spec is [SPEC.md](SPEC.md) with words defined in [CONTEXT.md](CONTEXT.md).

## Run it

```bash
npm install
npm run dev
```

Tests: `npm test` · Types: `npm run typecheck` · Build: `npm run build`

Demo click-path: [docs/demo-script.md](docs/demo-script.md).
