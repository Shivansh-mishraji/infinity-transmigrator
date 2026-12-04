# First Adventure — playable polish checkpoint (not rc1)

Verified earlier baseline a47533d7525359d7dcf5335d1f729ab0fe3e62b3: 72 automated tests, 45 Chromium cases, Node 22/24 CI; artifact run 47270052073. Independent source check matched 94 files and seven build assets. This candidate adds the remaining named skills with bounded economic/combat effects, a 14-lesson action-tracking tutorial, migration v18, keyboard shooting and Windows Python launcher. Current candidate verification is supplied by its own CI result; this file is not proof of passing.

## Release gate remains open

No claim of final professional art, final audio, complete property economy, complete mentor mechanics, player enjoyment, independently completed graphical playthrough or physical Android verification. Existing adventure and portable release remain playable at verified commits. Current release still needs representative physical mobile playtesting, accessibility and combat balance feedback, richer animations and original music/sound production, more meaningful residence improvements and subsequent property transfer. The full Arcane realm and all seven realms remain in scope. No main merge, final RC tag or public deployment.

## Installation

Extract the entire offline game ZIP. With Python 3 available, Windows users can double-click start-offline.cmd or run python start-offline.py; other platforms run python3 start-offline.py. Use the opened browser at http://127.0.0.1:8765/ and retain the same profile and port. Export saves separately, because browser data can be cleared. The Windows convenience script is packaged but has not been executed on a physical Windows device.


## First Adventure mobile polish — verified PC checkpoint

Commit `7529d06db4cd5dd9c5b7d7d2ddf0f7b220a5ede5`, hosted run 47274294116: 75 Node cases on Node 22/24 and 55 Chromium cases passed; production build and package verified. All 102 source files match recovered Git bundle; all seven asset manifest hashes independently match. Branch `checkpoints/first-adventure-polish` preserves the exact source. Original 47 browser cases use the retained expanded interface; eight new cases exercise the default mobile layout in online and offline projects: touch navigation/menu, complete adventure and three timeline-specific outcomes with 90-day aftermath, archery and visible projectile. Save schema v18 unchanged. Local Git DNS, offline npm dependency cache and local GUI access remain blocked. No manual graphical or physical device claim. No RC1 approval yet.
This is an owner-acceptance checkpoint, not the final rc1 tag. The original pixel-art pass is not a claim of professional artwork or fully complete animation coverage. Subjective quality and physical hardware remain acceptance gates. Android packaging candidate is separate from the preserved PC checkpoint.
