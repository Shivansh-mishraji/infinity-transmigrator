import { test } from 'node:test';
import assert from 'node:assert/strict';
import { castWard, freshMagic, tickMagic } from '../packages/combat/magic.ts';
import { initialFighter, initialWoodland, stepWoodland } from '../packages/combat/woodland.ts';
import { command, create } from '../packages/simulation/index.ts';

test('ward spends body mana, has windup and expiry, and cannot bypass recovery', () => {
  const magic = freshMagic();
  assert.equal(castWard(magic), true);
  assert.equal(magic.mana, 4);
  assert.equal(castWard(magic), false);
  assert.equal(tickMagic(magic), false);
  for (let i = 0; i < 8; i++) assert.equal(tickMagic(magic), true);
  assert.equal(tickMagic(magic), false);
  assert.equal(castWard(magic), false);
  while (magic.recovery) tickMagic(magic);
  assert.equal(castWard(magic), true);
  while (magic.recovery) tickMagic(magic);
  assert.equal(castWard(magic), false);
});

test('ward absorbs impact after guard and lessons require actual evidence', () => {
  const woods = initialWoodland();
  woods.position = { x: 9, y: 5 };
  woods.enemy.windup = 2;
  const player = initialFighter();
  player.guard = 3;
  castWard(player.magic);
  stepWoodland(woods, player, 10, false);
  stepWoodland(woods, player, 10, false);
  assert.equal(player.health, 20);
  assert.throws(() => command(create(), { type: 'woodland', action: 'learn' }), /cannot teach/);
});
