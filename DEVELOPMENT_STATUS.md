# Development status

Base checkpoint `2e0192e` on `production/checkpoint-02`. The branch retains the history of `main`.

| Area | Verified increment | Remaining |
| --- | --- | --- |
| Tooling | Strict TypeScript, Vite static build, locked dependencies, Node and browser CI configuration | Hosted CI run and release pipeline |
| Persistence | Three slots, autosave/manual save, concurrent-tab guard, backup recovery, portable import/export and v0.1 browser migration and v1 snapshot migration to body-aware v2 | Incremental storage, migrations for future versions, quota UX and larger-save profiling |
| Simulation | Seeded training, chronological scheduling, reproducible batched replay, fork isolation, authored event schedules and prerequisite rechecks | Full NPC agency, immutable references and historical forks |
| Graphics | Canvas settlement, collision, keyboard and touch-sized controls, proximity interaction and history | Distinct substantial maps, full assets and animations, audio, combat and complete interfaces |
| Worlds | Original storyline titles and two named characters and one playable three-stage conflict per realm | Complete authored storylines, world laws and realm-specific mechanics |
| Progression | Soul XP, strength and aging separated by body, mortality, newborn reincarnation and eligible adult vessels | Independent occupations and relationships for former bodies, detailed backgrounds and knowledge compatibility |
| Late game | Requirements indexed in TASKS.md | Engineering, civilization systems, apocalypse, War of Gods and post-war gameplay |

## Next implementation task

Implement the first autonomous NPC activity scheduler for specification §11. Replace monthly universal skill gains with persisted, realm-local decisions between earning resources, training and recovery. Give each decision prerequisites, costs and deterministic priority. Reuse the elapsed-time dispatcher and add a migration for saved NPC state. Verify replay under different time batches, independent progression without player intervention, active and inactive timeline isolation, and an NPC surpassing the player. Then connect NPC choices to the authored accords and recovery outcomes.

Current boundaries include shared terrain geometry, time-based body mortality, one vessel per realm and timeline history, and departing bodies that age and eventually die but do not yet choose activities. Newborn time is advanced through waiting until age sixteen. The supported travel model treats the current vessel as accompanying the soul on timeline switches. Multi-arc authored histories, economic and engineering simulation, combat, apocalypse, War of Gods, and release verification remain open.
