import { test } from 'node:test';
import assert from 'node:assert/strict';
import { command, create } from '../packages/simulation/index.ts';
import { exportSave, importLegacy, importSave } from '../packages/persistence/index.ts';
import { mass, moveQuantity, transferProvisions } from '../packages/resources/inventory.ts';

const move = (state, direction) => command(state, { type: 'move', direction });
const act = (state, operation, item = 'timber') => command(state, { type: 'resource', operation, item });
const inventory = state => state.branches[state.active].worlds[state.world].inventory;

test('extraction, storage and fabrication conserve resources and are persisted by causal receipts', async () => {
  const root = create();
  assert.throws(() => act(root, 'gather'), /Move to/);
  let state = move(root, 'west');
  state = act(act(state, 'gather'), 'gather');
  assert.equal(state.branches.root.day, 2);
  assert.equal(inventory(state).timber, 10);
  state = move(state, 'east');
  state = act(state, 'deposit');
  assert.equal(inventory(state).lockers['1'].timber, 1);
  state = act(state, 'withdraw');
  state = act(state, 'craft', 'brace');
  assert.equal(state.branches.root.day, 5);
  assert.deepEqual(inventory(state).packs['1'], { timber: 0, stone: 0, brace: 1 });
  assert.equal(mass(inventory(state).packs['1']), 4000);
  assert.equal(state.branches.root.events.filter(e => e.type === 'resource_transaction').length, 5);
  assert.deepEqual(await importSave(await exportSave(state)), state);
});

test('forks isolate finite deposits and work cannot overfill a pack', () => {
  const root = move(create(), 'west');
  let branch = command(root, { type: 'fork' });
  for (let i = 0; i < 6; i++) branch = act(branch, 'gather');
  assert.throws(() => act(branch, 'gather'), /transfer rejected/);
  assert.equal(inventory(branch).timber, 6);
  assert.equal(inventory(root).timber, 12);
  assert.equal(branch.branches.root.worlds.arcane.inventory.timber, 12);
});

test('ownership stays with the physical life after transmigration', () => {
  let state = command(create(), { type: 'train', days: 90 });
  state = act(move(state, 'west'), 'gather');
  state = act(move(state, 'east'), 'deposit');
  state = command(state, { type: 'travel', world: 'modern' });
  state = command(state, { type: 'travel', world: 'arcane' });
  assert.throws(() => act(state, 'withdraw'), /transfer rejected/);
  assert.equal(inventory(state).lockers['1'].timber, 1);
  assert.equal(inventory(state).packs['3'], undefined);
});

test('v7 migration leaves provisions unchanged and v8 rejects duplicated receipts or manufactured stock', () => {
  const fresh = create();
  const v7 = structuredClone(fresh);
  v7.version = 7;
  for (const world of Object.values(v7.branches.root.worlds)) delete world.inventory;
  assert.deepEqual(importLegacy(JSON.stringify(v7)), fresh);
  const state = act(move(fresh, 'west'), 'gather');
  const invalid = structuredClone(state);
  invalid.branches.root.events.push(invalid.branches.root.events[0]);
  assert.throws(() => importLegacy(JSON.stringify(invalid)), /Invalid event history/);
  inventory(state).packs['1'].timber++;
  assert.throws(() => importLegacy(JSON.stringify(state)), /Invalid inventory/);
});

test('rejected transfers leave both balances untouched and provision transfers conserve quantity', () => {
  const from = { quantity: 5, capacity: 5 };
  const to = { quantity: 2, capacity: 4 };
  for (const amount of [-1, 0, 0.5, 3, Infinity]) assert.throws(() => moveQuantity(from, to, amount));
  assert.equal(from.quantity, 5);
  assert.equal(to.quantity, 2);
  const household = { provisions: 8 };
  const heir = { provisions: 7 };
  transferProvisions(household, heir, 3);
  assert.equal(household.provisions, 5);
  assert.equal(heir.provisions, 10);
});
