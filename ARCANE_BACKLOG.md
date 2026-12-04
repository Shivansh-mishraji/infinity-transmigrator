# Arcane production backlog

The Forgotten Throne is the active production realm. Every row blocks the standalone release. Checkpoint verification applies only to the delivered slice.

| Milestone / experience | Dependencies | Acceptance and content | Automated and browser verification | Status |
| --- | --- | --- | --- | --- |
| A · Explore Vesper Hollow | Collision, save migration, availability manifest | Distinct starter map, useful sites, resource gathering, farm wage, bench recipe and local NPC interaction | Verify collisions, old spawn migration, saved farm receipts, mobile touch, and hidden future realms | Starter and Alderwake Wood delivered. Add archive interior and onboarding |
| A · Build and equip a work tool | Item definitions, durable instances, warehouse | Craft an Arcane work tool, equip it, use it at a location, repair or replace it. Equipment stays with its body | Verify conservation, body ownership, equipment-dependent output, and reload in browser | Drawknife delivered. Add conventional weapons and additional crafting jobs |
| A · Make a living | Granary, ownership, tools | Farm, craft and sell, including actual local stock, customer demand, and a safe noncombatant path | Verify scarcity, atomic trade, reproducible economy, and buying and selling on mobile | Open |
| A · Create and train a character | Starting circumstances, local content | Choose an identity and beginning conditions. Train attributes through actions and see effects | Verify old save compatibility and distinct browser starts | Open |
| B · Adventure | Equipment, health, movement | Fight authored creatures with responsive melee and defensive actions, find the first ruin, cast a spell and keep earned loot | Sim/input tests, death and estate integration, browser encounter and checkpoint reload | First encounter and evidence delivered. Next: mana and a learned ward, then the first ruin |
| C · Living kingdom | Regional links, professions, local trade | Multiple authored settlements, factions, NPCs and side stories with meaningful ordinary careers | Browser travel and scouting, replay and transaction tests | Open |
| D · The Forgotten Throne | Living kingdom, combat, magic, causal history | Authored reference arcs, divergent alliances and final confrontation, post-story and reincarnated play | Test prerequisite failures, alternate resolutions and saved timeline comparisons | Open |
| E · Standalone release | All earlier rows | Finished animation, art, audio, onboarding, accessibility, balancing, desktop and mobile compatibility, deployment readiness | Hosted and local suites, performance measurements, playthroughs, verified archives and release checklist | Open |

The first conflict over the Vesper Archive already supports divergent outcomes. Vesper Hollow's field wages, nearby timber stand, quarry and bench form the current civilian loop. The current Canvas art and short map are development visuals. No playable checkpoint is designated as a public realm release until the gate is met.

## Mandatory offline release acceptance

[OFFLINE_FIRST_ARCHITECTURE.md](OFFLINE_FIRST_ARCHITECTURE.md) is binding for every milestone and the standalone release. Add the installable browser manifest, versioned integrity-checked asset cache, offline startup/readiness, safe updates and actual production-build offline browser journeys. Keep this gate open until verified; preserve all existing gameplay acceptance criteria and the Arcane-only production order. Native packaging and offline verification are required when their respective editions are implemented.

Offline foundation passed hosted verification at b9f1c6422f829205d368314021ace239eb13825d. Full realm offline release gate remains open. Conventional club, sword, spear, shield and armor are an implementation candidate; verify before marking delivered. Bow, beneficiary allocation, archive interior and finished visuals/audio remain open.

Conventional equipment verified at 46e36460 (58 Node/29 Chromium). Forgotten Archive candidate extends B: authored rooms and doors, distinct enemy behavior, learned Ember Bolt, persistent boss resolution and return choices. Verify full offline journey and v14 migration before crediting delivery. Economy, estate beneficiaries and release-quality presentation remain open.

Archive gameplay verified at 05806b1d (61 Node/29 Chromium): full offline browser journey enters, opens doors, reads records, pacifies the guardian, claims Ledger, returns, decides outcome and reloads. Node tests cover combat, spell cost/line of sight, migration, unique loot and alternate outcomes. Market and named character creation, original pixel-style drawing, short animation and local audio are candidates pending CI. Full casual release still open.

Cooperative economy, named character creation, trap, pixel presentation and audio controls verified at 77823329 (64 Node/33 Chromium). Candidate v16 adds beneficiary transfer and Mending Light with dedicated boss combat and inheritance browser coverage. Full property model, additional professions, expanded disciplines, audiovisual polish, and standalone release gates remain open.

First Adventure: verified bow, arrows, collision, mobile aiming, farming/crafting/archery mastery and contextual guidance at b6f34e26 (70 Node/39 Chromium). Follow-up candidate adds selectable body appearance, four backgrounds with specialty thresholds, delayed consequences and lawful cooperative room occupancy; actual hosted results pending. Remaining gaps include full skill roster, richer home/property gameplay, interactive tutorial sequence, finished animations/music, mobile physical-device checks and final acceptance. No new realm work.

Verified a47533d7 (72 Node/45 Chromium): appearance and meaningful backgrounds, residence, delayed endings, offline profiling. Final candidate extends all named initial skills and interactive 14-lesson tutorial, v18 migration, screenshot and portable Windows launcher. Keep actual release gate open until latest verification and independent player quality checks. No new realm expansion.


## First Adventure mobile polish — verified PC checkpoint

Commit `7529d06db4cd5dd9c5b7d7d2ddf0f7b220a5ede5`, hosted run 47274294116: 75 Node cases on Node 22/24 and 55 Chromium cases passed; production build and package verified. All 102 source files match recovered Git bundle; all seven asset manifest hashes independently match. Branch `checkpoints/first-adventure-polish` preserves the exact source. Original 47 browser cases use the retained expanded interface; eight new cases exercise the default mobile layout in online and offline projects: touch navigation/menu, complete adventure and three timeline-specific outcomes with 90-day aftermath, archery and visible projectile. Save schema v18 unchanged. Local Git DNS, offline npm dependency cache and local GUI access remain blocked. No manual graphical or physical device claim. No RC1 approval yet.
Next: owner manual acceptance, accessibility/audio review, physical phone test, any resulting fixes. Generalized property, mentorship and other kingdom expansion remain deferred; no other realm work. Native Android wrapper candidate must pass separate build and runtime device checks.
