import { test } from 'node:test';
import assert from 'node:assert/strict';
import { command, create } from '../packages/simulation/index.ts';
import { importLegacy } from '../packages/persistence/index.ts';
import { harvest, initialGranary, payRations } from '../packages/resources/granary.ts';
import { isActiveRealm } from '../content/worlds/availability.ts';

test('simultaneous shifts cannot spend the same rations twice', () => {
  const reserve = initialGranary();
  const first = { provisions: 0 };
  const second = { provisions: 0 };
  for (let i = 0; i < 2; i++) payRations(reserve, [first, second][i], 12);
  const third = { provisions: 0 };
  assert.equal(payRations(reserve, third, 1), 0);
  assert.equal(first.provisions + second.provisions + third.provisions, 24);
  harvest(reserve, 100);
  assert.equal(reserve.stock, 60);
  assert.equal(reserve.stock, 24 + reserve.harvested - reserve.paid);
});

test('the fields pay timed wages to one physical life and timeline', () => {
  const state = create();
  assert.throws(() => command(state, { type: 'farm' }), /fields/);
  const fork = command(state, { type: 'fork' });
  const arrived = command(fork, { type: 'move', direction: 'south' });
  const worked = command(arrived, { type: 'farm' });
  const branch = worked.branches[worked.active];
  assert.equal(branch.day, 3);
  assert.equal(branch.worlds.arcane.farmPouches['1'], 2);
  assert.equal(branch.worlds.arcane.granary.stock, 22);
  assert.equal(worked.branches.root.worlds.arcane.granary.stock, 24);
  assert.deepEqual(worked.branches.root.worlds.arcane.farmPouches, {});
  assert.deepEqual(importLegacy(JSON.stringify(worked)), worked);
});

test('v8 migration moves a legacy position displaced by Vesper terrain and preserves other realms', () => {
  const state = create(1, 'modern');
  const old = structuredClone(state);
  old.version = 8;
  const oldArcane = old.branches.root.worlds.arcane;
  delete oldArcane.granary;
  delete oldArcane.farmPouches;
  oldArcane.position = { x: 1, y: 1 };
  const migrated = importLegacy(JSON.stringify(old));
  assert.equal(migrated.world, 'modern');
  assert.deepEqual(migrated.branches.root.worlds.modern, old.branches.root.worlds.modern);
  assert.deepEqual(migrated.branches.root.worlds.arcane.position, { x: 8, y: 5 });
  assert.equal(isActiveRealm('arcane'), true);
  assert.equal(isActiveRealm('modern'), false);
});
