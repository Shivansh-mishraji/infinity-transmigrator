import assert from 'node:assert/strict';
import { test } from 'node:test';
import { command, create } from '../packages/simulation/index.ts';
import { exportSave, importSave } from '../packages/persistence/index.ts';
import { distance, initialFighter, initialWoodland, startGuard, startSwing, stepWoodland } from '../packages/combat/woodland.ts';

const act = (state, action) => command(state, { type: 'woodland', action });
const walk = (state, direction) => command(state, { type: 'move', direction });
const arcane = state => state.branches[state.active].worlds.arcane;

function atGate() {
  let state = walk(create(), 'north');
  for (let i = 0; i < 6; i++) state = walk(state, 'east');
  return walk(state, 'south');
}

function approach(state) {
  for (let i = 0; i < 3; i++) state = walk(state, 'east');
  for (let i = 0; i < 4; i++) state = act(state, 'tick');
  return state;
}

test('fixed ticks and range control strikes, guarding, and cooldowns', () => {
  const woods = initialWoodland();
  woods.position = { x: 9, y: 5 };
  const player = initialFighter();
  assert.equal(startSwing(player), true);
  assert.equal(startSwing(player), false);
  stepWoodland(woods, player, 10, true);
  assert.equal(woods.enemy.health, 14);
  stepWoodland(woods, player, 10, true);
  assert.equal(woods.enemy.health, 9);
  assert.equal(startSwing(player), false);
  assert.equal(startGuard(player), true);
  stepWoodland(woods, player, 10, true);
  stepWoodland(woods, player, 10, true);
  assert.equal(player.health, 19);
});

test('a woodland death finalizes the body and keeps soul history through rebirth', async () => {
  let state = approach(act(atGate(), 'enter'));
  for (let i = 0; i < 80 && !state.bodies[0].death; i++) state = act(state, 'tick');
  assert.equal(state.bodies[0].deathCause, 'combat');
  assert.equal(state.soul.memories.length, 1);
  assert.throws(() => walk(state, 'west'), /needs a new body/);
  const reborn = command(state, { type: 'reincarnate' });
  assert.equal(reborn.soul.life, 2);
  assert.equal(arcane(reborn).woodland.fighters['1'].health, 0);
  assert.deepEqual(await importSave(await exportSave(reborn)), reborn);
});

test('victory, one evidence pickup, return and report are fork-local and persist', async () => {
  let state = approach(act(command(atGate(), { type: 'fork' }), 'enter'));
  for (let i = 0; i < 60 && arcane(state).woodland.enemy.health; i++) {
    const woods = arcane(state).woodland;
    const player = woods.fighters['1'];
    if (woods.enemy.windup === 1 && !player.swing) state = act(state, 'guard');
    else if (distance(woods.position, woods.enemy) === 1) state = act(state, 'attack');
    state = act(state, 'tick');
  }
  assert.equal(arcane(state).woodland.enemy.health, 0);
  state = act(state, 'loot');
  assert.throws(() => act(state, 'loot'), /Approach/);
  for (let i = 0; i < 3; i++) state = walk(state, 'west');
  state = act(state, 'leave');
  state = walk(state, 'north');
  for (let i = 0; i < 6; i++) state = walk(state, 'west');
  state = act(state, 'report');
  assert.equal(arcane(state).npcs[0].trust, 30);
  assert.equal(state.branches.root.worlds.arcane.woodland, undefined);
  assert.deepEqual(await importSave(await exportSave(state)), state);
});
