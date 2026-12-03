# Save schema

IndexedDB database `infinity-transmigrator`, database version 1. Store `slots` has primary key `slot`; allowed UI keys are `journey-1`, `journey-2`, and `journey-3`. Each record contains the integer revision, current snapshot and optional preceding snapshot. A write compares the caller's revision and atomically rotates snapshots.

A snapshot contains format version 1, JSON payload and SHA-256 over its UTF-8 bytes. The payload uses game schema version 1 and contains the global seed, sequence, active timeline and realm, soul progression and memories, and timelines. Each timeline contains ancestry, integer day, realm instances and event log. Realm instances currently contain the two authored NPC identities, their state, story stage, and optional walkable position.

The runtime schema in `packages/simulation/schema.ts` validates shape and timeline, NPC and causal references. Imports are size bounded. The loader tries the preceding snapshot if current validation fails. The browser validates and copies v0.1 localStorage JSON into an empty first slot. The original localStorage key is retained for recovery.

Upcoming schemas include physical lives, identities independent of NPC instances, inventories, settlements, scheduled story rules, relationships, snapshots and migrations for subsequent payload versions. Current writes persist whole snapshots.
