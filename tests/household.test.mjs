import { test } from 'node:test';
import assert from 'node:assert/strict';
import { create, command } from '../packages/simulation/index.ts';
import { exportSave, importLegacy, importSave } from '../packages/persistence/index.ts';

const wait = (state, days) => command(state, { type: 'advance', days });
const home = state => state.branches[state.active].worlds.arcane;
const help = state => command(state, { type: 'intervene', action: 'help', id: 'arcane:hero' });

test('a household admits one dependent and ages them into adult contributions in its own timeline', async () => {
  const childBranch = command(create(), { type: 'fork' });
  const early = wait(help(childBranch), 3650);
  const child = home(early).dependent;
  assert.ok(child);
  assert.equal(child.adult, false);
  assert.equal(early.branches.root.worlds.arcane.dependent, undefined);
  assert.deepEqual(wait(early, 3650), wait(wait(early, 1501), 2149));
  const adult = wait(early, 3650);
  assert.deepEqual(home(adult).dependent, { ...child, adult: true });
  const events = adult.branches[adult.active].events;
  assert.equal(events.filter(event => event.world === 'arcane' && event.type === 'dependent_joined').length, 1);
  assert.ok(events.some(event => event.type === 'dependent_adult' && event.parents.includes(child.id)));
  assert.deepEqual(await importSave(await exportSave(adult)), adult);
});

test('a dependent stays in the household as guardians die and the settlement assumes care', () => {
  let state = wait(help(create()), 700);
  assert.equal(home(state).dependent.guardian, 'arcane:hero');
  home(state).npcs[0].age = 84;
  state = wait(state, 365);
  assert.equal(home(state).dependent.guardian, 'arcane:rival');
  home(state).npcs[1].age = 84;
  state = wait(state, 365);
  assert.equal(home(state).dependent.guardian, 'community');
  const events = state.branches.root.events.filter(event => event.world === 'arcane' && event.type === 'dependent_guardian');
  assert.equal(events.length, 2);
  assert.equal(events[1].parents.length, 2);
  assert.deepEqual(importLegacy(JSON.stringify(state)), state);
});

test('v4 migration retains the household and v5 rejects a fabricated guardian', () => {
  const prior = wait(help(create()), 480);
  assert.ok(home(prior).household);
  assert.equal(home(prior).dependent, undefined);
  const migrated = importLegacy(JSON.stringify({ ...prior, version: 4 }));
  assert.deepEqual(migrated, prior);
  const later = wait(migrated, 500);
  home(later).dependent.guardian = 'modern:hero';
  assert.throws(() => importLegacy(JSON.stringify(later)), /Invalid dependent/);
});
