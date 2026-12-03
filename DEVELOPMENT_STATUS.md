# Development status

Base checkpoint `322beee` from `main`. The working branch is `production/checkpoint-02`.

| Area | Verified increment | Remaining |
| --- | --- | --- |
| Tooling | Strict TypeScript, Vite static build, locked dependencies, Node and browser CI configuration | Hosted CI run and release pipeline |
| Persistence | Three slots, autosave/manual save, concurrent-tab guard, backup recovery, portable import/export and v0.1 browser migration | Incremental storage, migrations for future versions, quota UX and larger-save profiling |
| Simulation | Seeded training, chronological scheduling, reproducible batched replay, fork isolation and divergent history | Independent lives, authored causal rules, immutable references and historical forks |
| Graphics | Canvas settlement, collision, keyboard and touch-sized controls, proximity interaction and history | Distinct substantial maps, full assets and animations, audio, combat and complete interfaces |
| Worlds | Original storyline titles and two named characters per realm retained | Complete authored storylines, world laws and realm-specific mechanics |
| Progression | v0.1 soul state and life counter retained | Persistent physical bodies, meaningful deaths and eligibility, reincarnation, transmigration and cross-world compatibility |
| Late game | Requirements indexed in TASKS.md | Engineering, civilization systems, apocalypse, War of Gods and post-war gameplay |

## Next implementation task

Implement persistent physical lives for specification §9 and the relevant §10 identity requirements. Add a payload migration from the current save that preserves soul XP, memories, branches and causal history. Require eligible destinations for transmigration and record a life transition atomically. Verify repeated transitions, previous-life persistence, save reload and separation of physical traits from retained soul knowledge. Then give each realm authored causal rules and register their dependency chains.
