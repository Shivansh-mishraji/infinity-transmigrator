# Development status

Base checkpoint `917d3d65ffafd1cd7c333cfd039010910f78e13d` on `production/checkpoint-02`. Social gameplay is developed on `production/relationships`.

| Area | Verified increment | Remaining |
| --- | --- | --- |
| Tooling | Strict TypeScript, Vite static build, locked dependencies, Node and browser CI configuration | Hosted CI run and release pipeline |
| Persistence | Three slots, autosave/manual save, concurrent-tab guard, backup recovery, portable import/export and v0.1 browser migration and body and NPC activity, social and household migrations through v5 | Incremental storage, migrations for future versions, quota UX and larger-save profiling |
| Simulation | Persisted NPC work, training and recovery, chronological scheduling, reproducible batched replay, fork isolation, authored event schedules and prerequisite rechecks | Directional relationships, replayable memories, mentorship, households and adopted dependents are integrated. Remaining work includes full NPC agency, immutable references and historical forks |
| Graphics | Canvas settlement, collision, keyboard and touch-sized controls, proximity interaction and history | Distinct substantial maps, full assets and animations, audio, combat and complete interfaces |
| Worlds | Original storyline titles and two named characters with occupations and biographies, activity-aware greetings, and one playable three-stage conflict per realm | Complete authored storylines, world laws and realm-specific mechanics |
| Progression | Soul XP, strength and aging separated by body, mortality, newborn reincarnation and eligible adult vessels | Independent occupations and relationships for former bodies, detailed backgrounds and knowledge compatibility |
| Late game | Requirements indexed in TASKS.md | Engineering, civilization systems, apocalypse, War of Gods and post-war gameplay |

## Next implementation task

Move NPC ration issuance onto finite settlement production. Give farms and warehouses owned ration inventory, make work draw wages from available stock, and make household upkeep and estates debit authoritative stock. Retain the existing personally owned ration quantities exactly during migration. Use source depletion and explicit renewable inputs, and verify that simultaneous work cannot pay from the same stock. Then add equipment slots, unique tools with durability, and a timed reservation-based recipe scheduler.

Current boundaries include shared terrain geometry, time-based body mortality, one vessel per realm and timeline history, and departing bodies that age and eventually die but do not yet choose activities. Newborn time is advanced through waiting until age sixteen. The supported travel model treats the current vessel as accompanying the soul on timeline switches. Multi-arc authored histories, economic and engineering simulation, combat, apocalypse, War of Gods, and release verification remain open.


NPCs currently choose one activity at each thirty-day boundary, including in inactive realms. Work creates local provisions and training consumes them. A settlement accord reduces training costs and a crisis lowers work yields. There is no shared marketplace or population-level simulation yet. Each new NPC has a realm-authored occupation and biography and two deterministic personality scores. Previous biographies are preserved on migration. Dialogue can recall a player intervention in the current timeline.

The relationship interface shows six directional values, twelve recent memories per NPC, and knowledge earned from mentorship. All retained and earlier social incidents remain in the timeline’s causal ledger. Residents can form one shared household per realm and timeline when an accord, mutual friendship and adequate provisions coincide. A household can adopt one dependent, pay upkeep, transfer guardianship after death, and receive provisions when the dependent reaches sixteen. The dependent remains attached to the household and has no independent occupation, mortality, or biological lineage yet.


## Checkpoint 07

Started at `f5945e25b7f8e3e479f66d9407140ea79f3f86db` on `production/relationships`. Version 6 promotes an adopted dependent to a resident associated with the same adoption identity. Education and realm determine the initial occupation. The resident can work, train, recover, move into a separate residence, and die. Guardianship history stays attached to the original dependent. The interface shows the resident and their occupation, activity, household, education and provisions.

Departed bodies autonomously work, train and recover on the departure timeline. They share no soul XP or agency with the player. Their scheduler stops at death. The current release records that activity in the life panel. Travel, independent social goals, trade and former-body relationships remain open.

Residents can form one adopted lineage per realm instance. There is no general second generation, genetic inheritance, asset succession, or estate inventory. The fixed-cast benchmark reaches zero living residents at year 100. See PERFORMANCE_REPORT.md.

## Checkpoint 08

Started at `eff5a5074e64b4bd73daf6ab0375b0a95bc7db0b` on `production/relationships`. New demographic rosters run on annual boundaries with at most ten active residents per realm and timeline. Authored regional catchments supply limited migration to settlements with vacant housing and functioning routes. Mature, provisioned, compatible adults can produce children. Orphan sponsorship records adoptive care separately from birth ancestry. Children learn from household support and enter the yearly activity scheduler on maturity. Deceased residents retain causal identity, and eligible children can inherit a bounded quantity of provisions.

The settlement register exposes parentage, adoptive care, ancestors, siblings and children after save and reload. It describes records in the currently selected settlement. The older adopted household is still separately represented. Population-wide relationship networks, multi-household institutions, complete estate assets, currency, and inventory are outstanding. Fictional loci currently affect individual variation and lifespan. Realm-specific supernatural abilities and scientific human genetics are still open.

## Checkpoint 09

Started at `da2791bc99d8a20f79e3be4c0fa1ab35ea0ead43` on `production/relationships`. Players can walk to finite timber and stone deposits, gather into a mass-limited pack, deposit into their life-owned warehouse locker, withdraw, and turn two timber lengths into one brace at the bench. Actions are recorded in the timeline ledger and inventory is validated by replay. Forks retain the inherited stock and subsequent actions are isolated. Ordinary belongings remain owned by their physical life.

Save v8 keeps all preexisting ration balances in place. They remain the single quantity on each existing resident activity record, with no mirrored copy in player inventory. Resident work, upkeep and estate transfers now use shared checked balance operations. Work still creates rations under the earlier abstract wage model. An actual warehouse wage reserve, conserved sources for wages, NPC ownership of raw materials, whole estates, reservations, equipment, currency, markets and combat remain open. The brace is a single processing action with time advancement; it is not a cancellable scheduled job. The three items use fictional material definitions and gameplay mass.
