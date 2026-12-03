# Architecture

- `content/worlds` defines realm metadata, settlement terrain and movement constraints.
- `packages/simulation` owns typed commands, state, timeline events and integer-day progression. It uses a keyed training draw and stable chronological dispatch across timelines. It has no DOM, storage, or rendering dependencies.
- `packages/persistence` validates v1 state, hashes the portable envelope and commits live and previous snapshots in one IndexedDB transaction. An optimistic revision prevents stale tabs from overwriting one another.
- `apps/game` renders the current region and history, translates input into commands, and updates the displayed state after the save transaction commits. The browser shell uses Canvas 2D and responsive HTML.
- Vite builds a static browser bundle. Node and Chromium verification use the same TypeScript simulation entry point as the game.

Forks copy existing timeline state and retain historical event IDs. Simulation currently runs on the main thread when a command advances time, with one update per scheduled boundary. Copy-on-write storage, worker execution, simulation level-of-detail, immutable authored baselines and historical forking remain required.
