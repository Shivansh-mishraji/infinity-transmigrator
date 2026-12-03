# Test report

The v0.1 baseline on `322beee` ran with Node 24.22.3 and passed all 8 tests. The new suite covers seeded and batched replay, movement, portable save integrity, malformed data, concurrent writes and rollback recovery. Browser coverage exercises a forked story, movement, reload, and migration at a mobile viewport.

See the checkpoint verification below for actual outcomes. The checked-in workflow defines hosted CI; local execution does not establish its hosted status.

## Checkpoint verification

- Node 24.22.3, npm 11.19.1, headless Chromium from the Cloud execution environment.
- `npm run typecheck` and `npm run build` succeeded.
- `npm test` passed 14 tests.
- `INFINITY_CHROMIUM=/usr/bin/chromium npm run test:browser` passed both tests against the production build.
