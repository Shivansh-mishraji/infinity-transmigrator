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
