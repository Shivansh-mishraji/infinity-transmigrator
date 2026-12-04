# Development status

Arcane is the sole active production realm. See [Arcane backlog](ARCANE_BACKLOG.md) and [future realm order](FUTURE_REALMS.md).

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

Implement and verify the essential offline browser foundation under OFFLINE_FIRST_ARCHITECTURE.md, then extend Alderwake to the first archive ruin and add a conventional training weapon. Preserve Vesper Ward and the latest verified combat and persistence behavior.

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

## Checkpoint 10

Started from remote `36db1f1bfd7784f9203e8e567ce7e745bb62c94b`. Normal production builds offer Arcane only. Existing saves in unreleased realms are retained and exportable. The shared simulation and transmigration remain available for development and compatibility testing.

Vesper Hollow has an authored layout, working fields, finite raw deposits, and bench and warehouse access. Arcane resident wages now debit a shared granary replenished by a bounded staffed harvest. Shortages reduce or prevent wage payments. Player farm shifts exchange three days of time for up to two available rations held in a timeline-local, life-owned pouch. Migration v9 preserves old holdings and relocates legacy Arcane positions only when new geometry obstructs them.

This is a starter village checkpoint. Tool equipment, adjacent exploration, trading, complete Arcane combat and magic, the broader storyline, finished visuals and audio, and release verification remain open.

## Checkpoints 11–12

Starting commit `33a8676072223044e581b8d9665ae1c35a581f9e`. Arcane remains the only active production realm.

Make a drawknife at the bench from a brace and stone. An equipped drawknife takes two timber lengths per successful assisted action and wears after three assisted actions. A timber length repairs it. Warehouse custody and physical-life ownership survive save, reload and timeline forks.

The east gate leads to Alderwake Wood. The Bramble husk pursues visitors, telegraphs attacks, and resolves strikes on the fixed-step clock. The player can attack unarmed or with the equipped drawknife, guard, step out of range, retreat, use gathered balm or rest at the settlement. One archive seal is recoverable from the defeated husk. Reporting it to Kael affects trust and the Arcane accord. Combat death ends the physical life and preserves the soul.

The drawknife can move between its owner's pack and locker. Cross-owner trade and estate equipment transfer remain open. Crafting advances time atomically, without a resumable job queue. Combat supports one distinct encounter and does not yet provide conventional weapon sets, spellcasting, dungeons or full animation. Arcane remains in development.

## Permanent offline-first directive — documentation checkpoint

Owner approved [OFFLINE_FIRST_ARCHITECTURE.md](OFFLINE_FIRST_ARCHITECTURE.md) for all seven realms. Latest observed gameplay commit before documentation changes: `5e3bb1a9ecc42852469137df03e45b41082aa5b1` (Vesper Ward); GitHub PR workflow reported success. TEST_REPORT.md records 54 Node and 12 Chromium tests at that checkpoint; these counts were not independently rerun during this documentation update.

Preliminary source audit: Vite static build and local TypeScript imports are a useful foundation; inspected index.html lacks a manifest link and inspected apps/game/main.ts has no service-worker registration. Architecture documents report transactional IndexedDB, snapshot copying, main-thread simulation and pending copy-on-write/worker/LOD work. The observed localStorage access is legacy save migration, not primary persistence. No mandatory external fetch was observed in the inspected entry point, but this is not an exhaustive dependency or asset audit. Offline startup, asset integrity, update recovery, quota behavior, performance, complete network independence and native portability remain unverified. No runtime code changed in this documentation checkpoint. Direct git checkout in the current execution environment failed with DNS error `Could not resolve host: github.com`; GitHub connector reads/writes were available. No local build or test execution claimed.

Next bounded task: implement manifest and production asset cache with explicit readiness and safe version transitions, then exercise cold offline launch after installation, gameplay, save/reload/export/import and network-request assertions in Chromium. Keep existing gameplay and old saves intact. Resume Arcane adventure development after the essential offline foundation is verified; all standalone release gates remain open.

## Offline application foundation — implementation candidate

Added production-build SHA-256 asset inventory, locally generated icons, install manifest, integrity-checked versioned service worker, readiness and persistence UI, loopback portable launcher, cold-profile offline test, failed offline update test, and offline runs of the existing browser journeys. Simulation and IndexedDB schema unchanged. Verification pending CI; no release gate closed. Baseline 8f62f283 had a hosted browser failure in the fifth woodland strike (11/12 passed), despite successful Node/typecheck/build steps. The journey now prepares through training before fighting; verify exact damage and timing in CI. Direct git DNS unavailable; source files were fetched from the exact published checkpoint using the authorized GitHub connector. Next after successful verification: conventional equipment and archive adventure.

First candidate `c9cbf284` hosted CI: both Node 22/24 typecheck, unit tests and production build passed. Browser suite 23/26 passed; trained damage was 5 rather than assumed 4, and farming increments the causal ID before forking, so a new test wrongly expected t1 rather than the allocated t2. Corrected expectations without changing game rules; add interrupted-install test and cache repair. Reverification pending.

## Verified offline foundation and conventional equipment candidate

Hosted run 47262947621 for `b9f1c6422f829205d368314021ace239eb13825d` passed Node 22/24, 54 Node tests, 27 Chromium cases (including 12 offline journey variants and three dedicated offline cases), production builds and verified checkpoint packaging. Artifact 15807637095 contains source, production ZIP, Git history, screenshot and checksums. The downloaded bundle recovered the exact Git commit; all 77 source files and all seven production asset hashes matched. Direct Git DNS remains unavailable, local npm cache lacks zod, and local browser access returned ERR_BLOCKED_BY_ADMINISTRATOR. No independent browser execution claimed. The new conventional gear candidate adds club, sword, spear, shield, armor, strength gates, slot exclusivity, wear receipts, repair, and unclaimed estate custody. Verification pending for this increment. Bow, beneficiary allocation, dungeon and release-quality presentation remain open. Arcane is the only active realm.

## Forgotten Archive adventure candidate

Baseline 46e36460 passed hosted run 47264173094 (58 Node, 29 Chromium); recovered local Git bundle and archive checksums confirmed. Added new collision map, persistent seal door, catalogue, rune, optional lower passage, three enemy profiles, phased Hollow Archivist, witness oath alternative, body-mana Ember Bolt, unique Witness Ledger and three different village resolutions. v14 migrates v13 without inventing archive progress. CI pending; full casual-release gate remains open (trading, beneficiary transfer, broader magic, animation/audio, character creation and polish). No mandatory network dependency added.

## Verified Archive; casual gameplay expansion candidate

Hosted run 47266484760 for `05806b1d5dac04057dab3dcbe0be31dca7f3b1fd`: 61 Node tests, all 29 Chromium journeys (including complete archive and return with networking disabled), Node 22/24 typecheck/build, artifact packaging and checksums passed. Downloaded source ZIP matched all 81 Git-tracked files; seven asset hashes matched. Artifact 15809640760 includes the real Archive screenshot. Candidate adds finite cooperative trade and wages, named seeded character creation, new v15 migration, a one-time rune trap, pixel-style local Canvas assets, short movement/hit animation, HUD bars, optional locally synthesized music and sound controls. Await hosted verification of this increment. No final casual release claim: beneficiary transfer, additional magic, bow/projectiles, full character/tutorial flow, art/audio polish and broader scenario verification remain open.

## Verified economy/presentation; estate and healing candidate

Commit 778233292a4d268489b8ed68bf0a1aea4a3dcefd, hosted run 47267426376 passed 64 Node and 33 Chromium cases, Node 22/24 typecheck/build and artifact packaging. The downloaded package independently matched all 84 source files and seven production assets; inspected real Archive screenshot shows improved local pixel sprites, floor textures, object drawings, HUD and layout. Audio control behavior is browser-tested, not independently listened to. Candidate v16 adds recorded/revocable equipment wills naming a living Kael or steward, causal one-time transfer, Mending Light learned from the Witness Ledger, and offline browser tests of the actual combat resolution and inheritance. Further property classes, ranged combat, polished animation/audio/tutorials and performance profiling remain open. No final casual-release claim.

## First Adventure polish checkpoint candidate

Starting verified `ccae6974d1946a0d6ca2e17bf9089ec213feca62` (67 Node/37 Chromium; independently confirmed 85 source files, seven production asset hashes and checkpoint checksums). Direct GitHub DNS still fails; local npm ci --offline returns ENOTCACHED for zod. Hosted CI is the execution environment. Verified ranged-combat increment `b6f34e26151416ca2a3de4773d53ab0d872d6883`, run 47269491705: 70 Node tests, 39 Chromium cases, Node 22/24 checks/build, and hosted artifact packaging passed. New bow/arrow recipes, body-owned ammo, directional fixed-step projectiles, wall/range collision, causal one-time ammunition and durability debits, mid-flight saves, activity-earned farming/crafting/archery mastery, and optional contextual guidance. Follow-up candidate adds body-specific selectable appearance/background, seed-based randomized profile, delayed Archive outcomes, and cooperative lodging after a paid shift with lawful lifetime occupancy and shorter rest. Browser profiling and ten-year engine benchmark are added; await actual results. Full release gate remains open: broader skill effects, full independent mobile playtesting, improved animations/audio, generalized property/inheritance, richer tutorial flow and complete subjective playability assessment. No final RC tag until gates pass.

## Verified character and lodging checkpoint; final polish increment

Hosted run 47270052073 for a47533d7525359d7dcf5335d1f729ab0fe3e62b3 passed 72 Node and 45 Chromium cases on Node 22/24. Independent artifact extraction matched 94 tracked files, all checksums and all seven assets. Production ZIP 84,677 bytes. Offline Chromium 1280x720 measured UI startup 106.6ms, movement 50.3ms, farming 64.7ms, save 49.8ms, reload 83.5ms and ten-year advance 68.5ms. Thirty idle rAF intervals averaged 16.66ms (p95 16.7ms). Hosted Node 24 ten-year simulation 14.85ms; export grew 10,139 to 130,581 bytes. These are single hosted samples, not hardware performance guarantees. Local GUI retry blocked ERR_BLOCKED_BY_ADMINISTRATOR. Final candidate extends skills with conserved extraction/sale bonuses, sword/spear mastery, guard and spell practice receipts, full action-tracking tutorial, v18 migration and convenience Windows script; new browser screenshots and CI verification pending. Android SDK absent; Capacitor evaluated, not installed. RC1 remains gated on manual playtesting, final animation/audio polish, expanded property and mentor behavior.


## First Adventure mobile polish — verified PC checkpoint

Commit `7529d06db4cd5dd9c5b7d7d2ddf0f7b220a5ede5`, hosted run 47274294116: 75 Node cases on Node 22/24 and 55 Chromium cases passed; production build and package verified. All 102 source files match recovered Git bundle; all seven asset manifest hashes independently match. Branch `checkpoints/first-adventure-polish` preserves the exact source. Original 47 browser cases use the retained expanded interface; eight new cases exercise the default mobile layout in online and offline projects: touch navigation/menu, complete adventure and three timeline-specific outcomes with 90-day aftermath, archery and visible projectile. Save schema v18 unchanged. Local Git DNS, offline npm dependency cache and local GUI access remain blocked. No manual graphical or physical device claim. No RC1 approval yet.
Next: owner manual acceptance, accessibility/audio review, physical phone test, any resulting fixes. Generalized property, mentorship and other kingdom expansion remain deferred; no other realm work. Native Android wrapper candidate must pass separate build and runtime device checks.
