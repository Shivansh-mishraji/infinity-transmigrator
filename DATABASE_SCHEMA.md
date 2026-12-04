# Save schema

IndexedDB database `infinity-transmigrator`, database version 1. Store `slots` has primary key `slot`; allowed UI keys are `journey-1`, `journey-2`, and `journey-3`. Each record contains the integer revision, current snapshot and optional preceding snapshot. A write compares the caller's revision and atomically rotates snapshots.

A snapshot contains format version 1, JSON payload and SHA-256 over its UTF-8 bytes. The payload uses game schema version 11 and contains the global seed, sequence, active timeline and realm, soul progression and memories, and timelines. Each timeline contains ancestry, integer day, realm instances and event log. Realm instances currently contain the two authored NPC identities, their state, story stage, and optional walkable position.

The runtime schema in `packages/simulation/schema.ts` validates shape and timeline, NPC and causal references. Imports are size bounded. The loader tries the preceding snapshot if current validation fails. The browser validates and copies v0.1 localStorage JSON into an empty first slot. The original localStorage key is retained for recovery.

Upcoming schemas include physical lives, identities independent of NPC instances, inventories, settlements, scheduled story rules, relationships, snapshots and migrations for subsequent payload versions. Current writes persist whole snapshots.

## Version 2 migration

The snapshot envelope, IndexedDB version and store keys are unchanged. Reads check the original checksum before schema migration. Version 1 migrates its known current incarnation into one reproducibly generated legacy body. Earlier memory records and historical events remain intact. The migration does not infer physical traits for past lives. The next committed write uses v2.

The `bodies` ledger contains numbered corporeal lives in entry order. Each entry stores its starting timeline, realm, day, age, lifespan, strength and entry method. Departures and deaths reference typed events by timeline, ID and day. The final entry represents the presently occupied or most recently deceased body. A former body continues aging where the soul left it and has its own mortality event. The permanent soul retains XP and past-life memories.


## Version 3 migration

Version 3 initializes each existing NPC with seed-derived discipline and thrift, two provisions, and zero fatigue. It preserves learned skill, biography and causal history. Prior activity is unknown until the next monthly decision. New saves require activity state for each NPC and reject a persisted decision dated after its timeline clock. Checksummed envelope format and the IndexedDB schema are unchanged.


## Version 4 migration

Each realm stores a social projection keyed by NPC ID. Each resident has directional ties toward the local peer and the player, a knowledge counter, and twelve recent personal memories. Memory entries store the event ID, counterpart, day, and interaction kind. Earlier interactions remain in the event ledger. A realm records the causal ID of its first shared household.

Older saves replay their existing aid and challenge events to initialize the projection. Traits, activities, physical lives and legacy story trust are preserved. Validation checks participants and replays the projection against the timeline ledger. The IndexedDB store and portable envelope are unchanged.


## Version 5 migration

The household formation reference is unchanged. An optional dependent projection stores the admission event ID, admission day, current guardian, and adult status. Admission, guardian transfer, and adulthood are causal events. Validation rebuilds this projection and checks guardian identity, references and the earliest adulthood date. Reading a v4 household preserves formation and leaves admission to the live simulation.


## Version 6 migration

Each adult dependent has one resident profile keyed to the adoption event. The physical identity is derived from that same event. The realm and adoption ID determine species and lifespan. The stored profile includes occupation, education, conditioning, provisions, fatigue, an activity decision, a separation flag, and an optional death day. Separation and death are verified against causal events. A branch inherits existing identity and gets an independent copy of activity and residence.

Migrating an adult v5 dependent creates one profile without inventing past education or work. A v5 departed body gains an independent activity record while preserving strength and the departure and death references. Physical bodies without a departure have no such record. Transactions and checksummed envelopes are unchanged.

## Version 7 migration

Each realm instance gains active and archived population records. Identity uses the causal arrival or birth event ID. Birth ancestry and adoptive care are distinct references. Birth validation checks established parents, maturity, age order, compatible contributor cohorts, and recomputes the fictional genome. Strictly earlier established dates prevent ancestry cycles. Death moves the record to the archive. A death may have one bounded provisions transfer to a surviving descendant, recorded by a causal event.

v6 starts with an empty new roster and preserves the existing adopted household, former vessels, soul, and historical progression. Start-up migration does not retroactively add births or transfers. The checksummed save envelope and IndexedDB transactions are unchanged.

The fictional model uses four integer loci in the range 0–100. Founders draw each locus from the seed and causal identity. Each child samples one parent per locus and adds bounded variation of up to three before clipping. Only the first locus currently affects lifespan, by at most four game years. Training, knowledge and possessions are not locus inputs. These are game parameters, with no claim to represent human genotypes.

## Version 8 migration

Every realm instance gains finite starting timber and stone stock and separate dictionaries of life-owned pack and warehouse stacks. Both dictionaries key on the physical life number. Pack mass capacity is 12 kg, and each locker has 24 units of capacity per stack. There's no legacy source for these variables, so migration initializes authored deposits and empty containers. Existing provision counts are preserved once, in their owner activity records.

Each resource event records operation, item, physical life and site coordinates. Its causal event ID is the transaction identity. The action takes place in that event's realm and timeline. Reads replay raw inventory receipts and reject invalid owners, locations, impossible transfers, or balances that differ. Forks mirror inherited state and preserve prior causal receipts. Immutable command execution and existing IndexedDB revision checks protect save writes against partial changes and stale tabs. Ration activity uses checked balance operations; recurring wage issuance and upkeep are still represented by their balances instead of reconstructible per-action receipts.

## Version 9 migration

Each Arcane instance gains a granary with 24 opening rations, capacity 60, and cumulative harvest and payment counters. Stock equals opening rations plus harvested rations minus paid rations. Each Arcane farm pouch is keyed to the physical life within its branch and reconstructible from causal farm shifts. Earlier provision and material balances are unchanged. Arcane positions that were valid in v8 but are obstructed in Vesper Hollow resolve to the archive courtyard. Other realms retain their terrain and save data.

## Versions 10 and 11

Tool instances use their crafting event ID. The realm inventory stores owning physical life, custody, durability and equipment state. Replay of tool and resource events checks ingredients, pack mass, ownership and wear. Revision 10 is accepted and upgraded without reconstructing unvisited areas.

Alderwake stores the optional visitor, tile position, per-life health, stamina, balm, strike timers and guard. Its enemy state, defeated status, finite balm and unique loot receipt stay with the timeline. Causal records link the first discovery, victory, evidence and report. Combat death is explicit and may precede natural lifespan expiry.

## Versions 12 and 13

Version 12 adds Vesper Ward soul lesson and body-specific mana and timers. Version 13 extends the equipment receipt format: absent kind still means a legacy drawknife. New gear has creation-event identity, kind, durability, physical owner and custody. Main, off-hand and body slots each allow one equipped item. Wear receipts debit durability after a hit or damage absorption. Death moves that timeline's body-owned equipment into an unclaimed estate with a causal death reference; no automatic reincarnation transfer. Earlier saves migrate without creating items or retroactive receipts. Beneficiary allocation remains open.

## Version 14

Optional branch-local archive state contains current visitor and position, seal/inscription/catalogue/rune/secret flags, three enemy health/positions/timers, pacification, a single body-owned Witness Ledger and one settlement resolution. Archive event receipts and parent links reconcile permanent discoveries, enemy defeat, treasure and decisions. Soul Ember knowledge references the first catalogue event across timelines. Casting uses existing body mana/recovery, with a persisted target and two fixed steps. Legacy v13 saves gain no fictional discoveries on migration. Archive deaths use the existing combat death and unclaimed equipment estate flow.

## Version 15

Optional Arcane cooperative market stores treasury (48 initial crowns), merchant purse (36), stock of timber/stone/brace, and body-keyed wallets. Market events reconcile each atomic purchase/sale against the raw inventory ledger, and each wage references a unique prior farm shift. No retroactive wages for legacy shifts. Coins are integer units and total 84 per timeline from its initial cooperative allocation. Soul may hold an optional player-selected name; seed remains the existing deterministic source of traits. The Archive floor trap has an optional sprung flag validated against its one-time causal receipt. v14 and earlier migrate without granting free property or wages.

## Version 16

Equipment wills are timeline events recorded at the warehouse. A surviving authored NPC may be named or the will revoked. The death reducer first places eligible gear into estate custody, then transfers each item once using its existing creation ID and a death-linked estate receipt. Beneficiary custody records the NPC legal recipient separately from the originating physical-life provenance; it cannot be equipped or retrieved by the reborn player. Ledger replay checks beneficiary survival, will history, estate and item causes, and completion. NPC recipient property is retained historically after their death; household, institutional and borrowed property and subsequent recipient estates are not yet generalized. The Witness Ledger teaches Mending Light; v15 migrations derive its soul lesson reference from the earliest existing Ledger receipt. Body mana and two-step healing windup persist in the existing magic state.

## Version 17

Optional body profile includes validated skin tone, hairstyle, hair color, outfit and starting background. Earlier bodies retain their original traits and appearance defaults. Bow/arrow crafting and shooting add event receipts. Four arrows consume one timber and stone; quiver capacity 24, 100g per arrow. Shot spends one arrow and one bow durability atomically and carries an event-linked in-flight projectile (two preparation steps, five-cell maximum). Inventory replay validates receipts; legacy v16 saves gain no ammunition. Skill mastery is derived from timeline-local activity receipts for the current life, avoiding a separate mutable counter. A residence claim references a prior same-life farm shift and grants personal lawful occupancy at the cooperative; death or departure ends occupancy. Existing material locker remains personal storage. The room is not a transferable land title. Delayed archive legacy references the original narrative choice after at least 30 days. No retroactive wages or invented property.

## Version 18

Adds optional skillBonus and spell identifiers to causal events, guard_practice and spell_cast receipts. Extraction and trading replay validate that at least six qualifying earlier actions preceded each premium; old v17 and earlier events without a premium marker replay exactly as before. Weapon practice counts successful wear receipts for matching equipment creation. Magic control and per-spell cooldown practice derive from cast receipts linked to the woodland discovery. Body skill mastery is branch-local; learned spells remain soul knowledge. v17 imports retain profile, projectiles, occupancy, previous lives and historical decisions. Tutorial progress is a browser-local preference, separate from authoritative saves, and does not grant gameplay resources.
