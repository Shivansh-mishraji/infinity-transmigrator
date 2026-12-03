import assert from 'node:assert/strict';
import { test } from 'node:test';
import { command, create } from '../packages/simulation/index.ts';
import { importLegacy, exportSave, importSave } from '../packages/persistence/index.ts';
import { promote } from '../packages/families/resident.ts';

const advance = (s, days) => command(s, { type: 'advance', days });
const realm = s => s.branches[s.active].worlds.arcane;
const aid = s => command(s, { type: 'intervene', action: 'help', id: 'arcane:hero' });

test('an adult preserves their childhood identity and lives independently after both guardians die', async () => {
  const child = advance(aid(create()), 3650);
  assert.equal(realm(child).resident, undefined);
  const grown = advance(child, 3650);
  const profile = realm(grown).resident;
  assert.equal(profile.id, 'resident:' + realm(child).dependent.id);
  assert.ok(profile.activity.last);
  assert.ok(profile.education > 0);
  assert.equal(grown.branches.root.events.filter(e => e.type === 'dependent_adult' && e.world === 'arcane').length, 1);
  const originalGuardian = realm(grown).dependent.guardian;
  for (const guardian of realm(grown).npcs) guardian.age = 84;
  const alone = advance(grown, 730);
  assert.equal(realm(alone).npcs.filter(npc => npc.alive).length, 0);
  assert.equal(realm(alone).resident.id, profile.id);
  assert.equal(realm(alone).dependent.guardian, originalGuardian);
  assert.equal(realm(alone).resident.separated, true);
  assert.ok(realm(alone).resident.activity.last.day > profile.activity.last.day);
  assert.deepEqual(await importSave(await exportSave(alone)), alone);
});

test('v5 grown dependents upgrade without duplicate promotion or retroactive work', () => {
  const grown = advance(advance(aid(create()), 3650), 3650);
  const { resident, education, ...oldRealm } = realm(grown);
  const previous = structuredClone(grown);
  previous.version = 5;
  previous.branches.root.worlds.arcane = oldRealm;
  previous.branches.root.events = previous.branches.root.events.filter(e => !e.type.startsWith('resident_'));
  const migrated = importLegacy(JSON.stringify(previous));
  assert.equal(realm(migrated).resident.id, resident.id);
  assert.equal(realm(migrated).resident.activity.last, undefined);
  assert.deepEqual(migrated, importLegacy(JSON.stringify(migrated)));
});

test('education affects occupation and fictional species have different lifespans', () => {
  const dependent = { id: 'e1', guardian: 'arcane:hero', admitted: 600, adult: true };
  assert.notEqual(promote(1, 'arcane', dependent, 0).occupation, promote(1, 'arcane', dependent, 6).occupation);
  assert.ok(promote(1, 'divine', dependent, 6).lifespan > promote(1, 'arcane', dependent, 6).lifespan);
});

test('a former vessel works without controlling the soul and stops on death', () => {
  const trained = command(create(), { type: 'train', days: 100 });
  let state = command(trained, { type: 'travel', world: 'modern' });
  const soul = structuredClone(state.soul);
  state = command(state, { type: 'fork' });
  state = advance(state, 365);
  assert.equal(state.bodies[0].departure.branch, 'root');
  assert.ok(state.bodies[0].independent.last);
  assert.deepEqual(state.soul, soul);
  for (let i = 0; i < 10; i++) state = advance(state, 3650);
  const former = structuredClone(state.bodies[0]);
  assert.ok(former.death);
  assert.deepEqual(advance(state, 3650).bodies[0], former);
});
