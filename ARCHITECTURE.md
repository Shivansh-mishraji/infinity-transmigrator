# Architecture

- `content/worlds` defines realm metadata, settlement terrain and movement constraints.
- `packages/simulation` owns typed commands, state, timeline events and integer-day progression. It uses a keyed training draw and stable chronological dispatch across timelines. It has no DOM, storage, or rendering dependencies.
- `packages/persistence` validates v5 state and migrates v1–v4 saves, hashes the portable envelope and commits live and previous snapshots in one IndexedDB transaction. An optimistic revision prevents stale tabs from overwriting one another.
- `apps/game` renders the current region and history, translates input into commands, and updates the displayed state after the save transaction commits. The browser shell uses Canvas 2D and responsive HTML.
- Vite builds a static browser bundle. Node and Chromium verification use the same TypeScript simulation entry point as the game.

Forks copy existing timeline state and retain historical event IDs. Simulation currently runs on the main thread when a command advances time, with one update per scheduled boundary. Copy-on-write storage, worker execution, simulation level-of-detail, immutable authored baselines and historical forking remain required.

- `packages/souls` derives body traits and realm vessel eligibility from stable inputs. The simulation schedules physical deaths alongside the timeline clock and records links from the life ledger to historical events.
- `content/worlds/lives.ts` defines fictional origins and compatible vessels. `content/worlds/stories.ts` supplies one original conflict per realm with dates, trust thresholds and authored outcomes. Final resolutions re-evaluate actor survival, accord history and current trust.

- `packages/ai` scores work, training and recovery against provision costs, fatigue, authored settlement outcomes and seeded personality. Each timeline owns its NPC activity state. Dialogue reads the active timeline’s intervention history.

- The social reducer reads realm-local causal events and maintains directional ties, recent memories and knowledge. The scheduler emits shared work, dispute, mentorship and household events. Migration replays the same reducer, and v4 validation compares the stored projection against the event ledger.

- The household projection follows admission, guardian transfers and adulthood in the causal ledger. Household care and adult contributions use the existing monthly scheduler.

The population scheduler updates yearly on the existing timeline clock. Existing household and former-vessel schedulers remain separate. The new activity loop traverses the bounded living population, while indexed lineage and the causal ledger retain archived identities.

The resource package validates two-sided quantity moves and owns pack, locker and site rules. Raw inventory receipts live in the same timeline event ledger as narrative events. Ration work and estate operations share quantity checks while retaining owner-local balances.


## Realm releases

The product is developed vertically in the release order listed in FUTURE_REALMS.md. The production browser entry point uses a validated availability manifest. Future realm simulation and saved state remain supported, with unreleased environments hidden in production. Developer mode can exercise them from the Vite development server.

Arcane's authored terrain supplies collision and Canvas rendering. The monthly staffed harvest deposits finite stock into the granary. The existing scheduler serializes wage draws from that same stock. NPCs and farm shifts use checked transfers, and the saved granary reconciles opening stock with harvested stock and payments.

Alderwake's simulation is separate from Canvas rendering. A visible browser session submits a discrete 250 ms combat step while visiting. Busy saves can delay steps; it does not catch up from wall time or progress in a hidden tab. Attacks check reach at impact. Accelerated training and other calendar actions require returning to Vesper Hollow. Rest advances the calendar by three days.

## Offline installation and conventional equipment

Production postbuild generates SHA-256 asset inventory and a versioned service worker. Install verifies all assets before activation; existing controlled clients finish before a replacement activates. IndexedDB is independent of cache management. Portable builds serve at a fixed loopback origin. Shared equipment definitions connect crafting, ownership, slots, attack timing, defense and causal wear/estate receipts.

The Archive simulation package defines authored collision, contextual mechanisms, enemy profiles, target line-of-sight and fixed-step combat. The shared command reducer owns interactions, causal events, equipment wear, body death and village outcomes. Rendering consumes state only. Archive state is scoped to the active timeline, and soul spell knowledge retains the catalogue event reference.

The Vesper cooperative uses finite integer accounts and replayed market receipts integrated with pack inventory validation. Wages reference a unique farm shift. New character creation chooses a named soul and deterministic seed. Canvas pixel drawings, transient movement/hit interpolation and Web Audio synthesis are local presentation adapters; animation and audio cannot change authoritative commands or combat timing.

The v17 projectile runs on fixed-step authoritative combat logic and consumes a causal arrow shot receipt before flight. Movement and collisions are local; rendering only depicts projectile state. Activity mastery is derived from existing causal events with body background specialties, not from presentation or external services. Residence uses a validated work-linked occupancy receipt rather than duplicating property state. Delayed ending events are dispatched on the existing historical schedule.


The mobile shell moves existing authoritative command controls into modal drawers rather than duplicating game logic. Default compact HUD and touch actions share the same world state; the expanded interface remains selectable in settings. Cached static terrain, weapon silhouettes, hit indicators and synthesized scene audio remain non-authoritative presentation. Android candidate uses AndroidX WebKit asset loader, origin-scoped document messages, existing IndexedDB and lifecycle pause/resume; no backend or save version change.
