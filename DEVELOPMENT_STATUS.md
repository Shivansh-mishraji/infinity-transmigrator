# Development status

Base checkpoint `b2b6ee7` on `production/checkpoint-02`. The branch retains the history of `main`.

| Area | Verified increment | Remaining |
| --- | --- | --- |
| Tooling | Strict TypeScript, Vite static build, locked dependencies, Node and browser CI configuration | Hosted CI run and release pipeline |
| Persistence | Three slots, autosave/manual save, concurrent-tab guard, backup recovery, portable import/export and v0.1 browser migration and body and NPC activity migrations through v3 | Incremental storage, migrations for future versions, quota UX and larger-save profiling |
| Simulation | Persisted NPC work, training and recovery, chronological scheduling, reproducible batched replay, fork isolation, authored event schedules and prerequisite rechecks | Full NPC agency, immutable references and historical forks |
| Graphics | Canvas settlement, collision, keyboard and touch-sized controls, proximity interaction and history | Distinct substantial maps, full assets and animations, audio, combat and complete interfaces |
| Worlds | Original storyline titles and two named characters with occupations and biographies, activity-aware greetings, and one playable three-stage conflict per realm | Complete authored storylines, world laws and realm-specific mechanics |
| Progression | Soul XP, strength and aging separated by body, mortality, newborn reincarnation and eligible adult vessels | Independent occupations and relationships for former bodies, detailed backgrounds and knowledge compatibility |
| Late game | Requirements indexed in TASKS.md | Engineering, civilization systems, apocalypse, War of Gods and post-war gameplay |

## Next implementation task

Implement timeline-local relationships and durable personal memories for §§10–11. Start with reciprocal NPC affinities and a bounded memory record for shared work, aid, and disputes. Link memories to causal events, make dialogue and cooperative work read those records, and preserve existing histories through migration. Verify relationship isolation across a fork, save round-trips, and different outcomes with and without player intervention. Then extend the model to families and former player bodies.

Current boundaries include shared terrain geometry, time-based body mortality, one vessel per realm and timeline history, and departing bodies that age and eventually die but do not yet choose activities. Newborn time is advanced through waiting until age sixteen. The supported travel model treats the current vessel as accompanying the soul on timeline switches. Multi-arc authored histories, economic and engineering simulation, combat, apocalypse, War of Gods, and release verification remain open.


NPCs currently choose one activity at each thirty-day boundary, including in inactive realms. Work creates local provisions and training consumes them. A settlement accord reduces training costs and a crisis lowers work yields. There is no shared marketplace or population-level simulation yet. Each new NPC has a realm-authored occupation and biography and two deterministic personality scores. Previous biographies are preserved on migration. Dialogue can recall a player intervention in the current timeline.

GitHub read access confirmed `origin/main` at `322beee` before development. The branch push preflight returned HTTP 403 for the configured account. The working branch and complete bundle preserve the newer checkpoints pending repository write access.
