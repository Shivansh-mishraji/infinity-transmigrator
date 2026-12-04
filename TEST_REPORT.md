# Test report

The v0.1 baseline on `322beee` ran with Node 24.22.3 and passed all 8 tests. The new suite covers seeded and batched replay, movement, portable save integrity, malformed data, concurrent writes and rollback recovery. Browser coverage exercises a forked story, movement, reload, and migration at a mobile viewport.

See the checkpoint verification below for actual outcomes. The checked-in workflow defines hosted CI; local execution does not establish its hosted status.

## Checkpoint verification

- Node 24.22.3, npm 11.19.1, headless Chromium from the Cloud execution environment.
- `npm run typecheck` and `npm run build` succeeded.
- `npm test` passed 14 tests.
- `INFINITY_CHROMIUM=/usr/bin/chromium npm run test:browser` passed both tests against the production build.

## Checkpoint 03 verification

- Node 24.22.3 and system Chromium. TypeScript and the Vite production build succeeded.
- `npm test` passed 20 tests, including v1 IndexedDB migration, v2 physical body validation and round-trip, vessel rules, deterministic mortality, and the seven realm schedules.
- `INFINITY_CHROMIUM=/usr/bin/chromium npm run test:browser` passed 3 tests. These cover branch divergence, mobile v0.1 import and movement, and the life-cycle UI through reload.
- An initial browser invocation hit a stale Vite process lock. The browser suite now uses its own loopback port and bypasses Vite’s process marker while keeping strict port binding. The complete browser suite passed with that configuration.
- Hosted CI, multi-browser coverage and release-scale performance remain unverified.

## Checkpoint 04 verification

- Node 24.22.3 type check and Vite production build succeeded.
- `npm test` passed all 25 tests. New tests cover decision prerequisites and costs, inactive realm progression, local fallout, replay and branch isolation, save migration, and timeline-specific dialogue memory.
- Chromium passed all four browser tests. The new resident panel retains occupation and activity over reload. The branch journey verifies contextual dialogue after aid.
- Hosted CI remains unverified.

## Checkpoint 05 verification

- Type checking and the production build passed on Node 24 in the Cloud workspace.
- All 28 Node tests passed, including v3 migration, false memory reference rejection, deterministic relationship divergence, shared household formation and directional mentorship.
- All 5 Chromium tests passed. The relationship panel showed the correct causal memory after a full reload and after switching between timelines.

## Checkpoint 06 verification

- All 31 Node tests and all 6 Chromium tests passed. Type checking and production build succeeded.
- New checks cover adoption, replay across time batches, transfer to a surviving resident and then to community care, adulthood, fork isolation, save round-trip, migration and fabricated guardian rejection.
- The preceding social increment passed the hosted Node 22 and 24 verification matrix.

## Checkpoint 07 verification

- Strict TypeScript and the production build passed. All 35 Node tests and 6 Chromium tests passed locally.
- New tests verify stable adult identity, continued work after both guardians die, realm lifespan variation, education-based occupation selection, v5 migration without retroactive work, and independent former-body activity until death.
- The first local run exposed a settlement where training alone never yielded a funded education. Funded work under an accord now teaches relevant skills. The lifecycle test and complete suites passed after the change.

## Checkpoint 08 verification

- Strict TypeScript, 39 Node tests and the production build passed. Seven Chromium tests cover existing gameplay and the new family register after reload.
- New Node coverage includes later generations, healthy versus crisis outcomes, fork isolation, split replay, v6 migration, genealogical validation and duplicate estate receipts.
- One early long-run validation failed because a newly arrived parent was allowed to reproduce on the same day. The scheduler now requires establishment before the birth day. The initial family-register browser test used the wrong status element and an ambiguous label locator. The test now reads the in-game clock and selects from the register directly.

## Checkpoint 09 verification

- Strict TypeScript and the production build passed.
- 44 Node tests passed. New cases cover finite collection, mass limits, ownership after transmigration, fork isolation, legacy conservation, atomic failure and rejected forged stock or duplicate event IDs.
- 8 Chromium tests passed, including movement to the timber stand, deposit, reload and authorized withdrawal.

## Checkpoint 10 verification

- Strict TypeScript, production build and 47 Node tests passed.
- Ten Chromium tests passed, including Arcane-only destinations, local reincarnation, old unreleased-save preservation, and a three-day farm shift followed by reload.
- A browser screenshot of the completed shift was inspected in the Cloud workspace.

## Checkpoint 11 drawknife

TypeScript, production build, 49 Node tests and 11 Chromium tests passed locally. The new journey crafts and equips a drawknife and proves a doubled extraction and persisted wear after reload. Node tests also cover breakage, repair, warehouse custody, fork isolation and v9 migration.

## Checkpoint 12 Alderwake Wood

Strict TypeScript, the production build, 52 Node tests and 12 Chromium tests passed. The browser walk reaches the woods, completes a timed fight, claims the seal once, reloads and returns to Vesper Hollow. Node tests cover cooldowns, guarding, fixed step resolution, combat death, reincarnation, branch isolation and reporting the archive seal.

## Checkpoint 13 Vesper Ward

Strict TypeScript, production build, 54 Node tests and 12 Chromium tests passed. The browser journey now reports the seal, learns the ward from Kael, casts and reloads with the depleted mana balance. New tests check windup, duration, cooldown, guard stacking and lesson eligibility. During testing an input could coincide with an IndexedDB combat write and be dropped. The browser now keeps one pending player command while busy. Automatic ticks are skipped while a write is in progress.

## Offline-first checkpoint verification

Commit `b9f1c6422f829205d368314021ace239eb13825d`, hosted run 47262947621: Node 22/24 typecheck, 54 Node tests, production builds, and all 27 Chromium cases passed. Source archive, offline build ZIP, full Git history bundle, screenshot and checksums were created and verified. Twelve prior journeys ran with networking disabled. Dedicated tests verified cold persistent-profile restart, save transfer, disconnected update and interrupted new-version installation. Conventional equipment candidate tests are added and awaiting CI.

## Archive candidate

The prior equipment checkpoint 46e36460 passed hosted Node 22/24, 58 Node tests and 29 Chromium cases (run 47264173094). New Archive command, combat, migration and complete browser journey checks have been added; result pending hosted CI. No independent browser execution claimed for this increment.

## Verified Archive checkpoint

Commit `05806b1d5dac04057dab3dcbe0be31dca7f3b1fd`, hosted run 47266484760: 61 Node tests, 29 Chromium cases, Node 22/24 typecheck and production build passed. The first attempt exposed an equal-distance target in the Ember test; the corrected test explicitly targets the wisp and verifies a line-of-sight miss. Archive full browser journey and offline variant passed. Artifact checksums, all 81 source files and seven asset hashes independently matched. Added market, character creation, hazard and mobile audio/motion control tests; new candidate results pending.

## Verified economy and visual checkpoint

778233292a4d268489b8ed68bf0a1aea4a3dcefd, run 47267426376: 64 Node and 33 Chromium cases passed, including named character creation, work, trade, mobile settings controls and prior offline adventure. Artifacts and checksums passed; source ZIP independently matched 84 Git files and all seven assets. v16 beneficiary, Mending Light and actual boss combat scenarios are pending verification.

## Verified ranged-combat checkpoint

`b6f34e26151416ca2a3de4773d53ab0d872d6883`, hosted run 47269491705: 70 Node tests, 39 Chromium cases, production build and artifact packaging passed. Tests cover projectile walls/range/collisions, causal arrows and bow wear, fork isolation, save migration, mobile aiming and guidance preference. Follow-up tests cover profile creation, specialty, delayed ending, residence and production UI profiling; results pending. No local execution claim.


## First Adventure mobile polish — verified PC checkpoint

Commit `7529d06db4cd5dd9c5b7d7d2ddf0f7b220a5ede5`, hosted run 47274294116: 75 Node cases on Node 22/24 and 55 Chromium cases passed; production build and package verified. All 102 source files match recovered Git bundle; all seven asset manifest hashes independently match. Branch `checkpoints/first-adventure-polish` preserves the exact source. Original 47 browser cases use the retained expanded interface; eight new cases exercise the default mobile layout in online and offline projects: touch navigation/menu, complete adventure and three timeline-specific outcomes with 90-day aftermath, archery and visible projectile. Save schema v18 unchanged. Local Git DNS, offline npm dependency cache and local GUI access remain blocked. No manual graphical or physical device claim. No RC1 approval yet.
