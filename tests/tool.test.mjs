import { test } from 'node:test';
import assert from 'node:assert/strict';
import { create, command } from '../packages/simulation/index.ts';
import { exportSave, importSave, importLegacy } from '../packages/persistence/index.ts';

const move = (state, direction) => command(state, { type: 'move', direction });
const resource = (state, operation, item) => command(state, { type: 'resource', operation, item });
const tool = (state, operation, id) => command(state, { type: 'tool', operation, id });
const inventory = state => state.branches[state.active].worlds.arcane.inventory;

function makeTool() {
  let state = move(create(), 'west');
  state = resource(resource(state, 'gather', 'timber'), 'gather', 'timber');
  state = move(state, 'east');
  state = resource(state, 'craft', 'brace');
  state = move(move(state, 'east'), 'east');
  state = resource(state, 'gather', 'stone');
  state = move(move(state, 'west'), 'west');
  return tool(state, 'make');
}

test('a drawknife conserves components, doubles extraction, wears, breaks and repairs', async () => {
  let state = makeTool();
  const id = Object.keys(inventory(state).tools)[0];
  assert.deepEqual(inventory(state).packs['1'], { timber: 0, stone: 0, brace: 0 });
  state = move(tool(state, 'equip', id), 'west');
  for (let use = 0; use < 3; use++) {
    const before = inventory(state).timber;
    state = resource(state, 'gather', 'timber');
    assert.equal(inventory(state).timber, before - 2);
    state = move(state, 'east');
    state = resource(state, 'deposit', 'timber');
    state = resource(state, 'deposit', 'timber');
    state = move(state, 'west');
  }
  assert.equal(inventory(state).tools[id].durability, 0);
  const before = inventory(state).timber;
  state = resource(state, 'gather', 'timber');
  assert.equal(inventory(state).timber, before - 1);
  state = tool(move(state, 'east'), 'repair', id);
  assert.equal(inventory(state).packs['1'].timber, 0);
  assert.equal(inventory(state).tools[id].durability, 3);
  assert.deepEqual(await importSave(await exportSave(state)), state);
});

test('warehouse custody and forks preserve unique ownership and v9 migration creates no tools', () => {
  const state = makeTool();
  const id = Object.keys(inventory(state).tools)[0];
  const fork = command(state, { type: 'fork' });
  const stored = tool(tool(fork, 'equip', id), 'store', id);
  assert.equal(inventory(stored).tools[id].equipped, false);
  assert.equal(inventory(stored).tools[id].custody, 'locker');
  assert.equal(stored.branches.root.worlds.arcane.inventory.tools[id].custody, 'pack');
  assert.throws(() => tool(stored, 'equip', id), /Retrieve/);
  assert.equal(inventory(tool(stored, 'retrieve', id)).tools[id].custody, 'pack');
  const previous = create();
  previous.version = 9;
  for (const world of Object.values(previous.branches.root.worlds)) delete world.inventory.tools;
  const migrated = importLegacy(JSON.stringify(previous));
  assert.deepEqual(migrated, create());
});
