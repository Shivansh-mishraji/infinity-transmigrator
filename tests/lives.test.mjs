import { test } from 'node:test';
import assert from 'node:assert/strict';
import { command, create } from '../packages/simulation/index.ts';
import { currentLife } from '../packages/souls/index.ts';
import { exportSave, importLegacy, importSave } from '../packages/persistence/index.ts';

function wait(state, days) {
  for (; days > 0; days -= 3650) state = command(state, { type: 'advance', days: Math.min(days, 3650) });
  return state;
}

test('death is deterministic, preserves soul, and unlocks newborn reincarnation', async () => {
  const trained = command(create(31), { type: 'train', days: 42 });
  assert.throws(() => command(trained, { type: 'reincarnate' }), /after death/);
  const remaining = currentLife(trained).lifespan - currentLife(trained).ageDays;
  const elder = wait(trained, remaining - 1);
  const dead = wait(elder, 2);
  assert.deepEqual(wait(wait(elder, 1), 1), dead);
  assert.equal(currentLife(dead).death.day, remaining + 42);
  assert.equal(dead.soul.memories.at(-1).day, currentLife(dead).death.day);
  assert.throws(() => command(dead, { type: 'move', direction: 'east' }), /new body/);
  const next = command(dead, { type: 'reincarnate', world: 'shinobi' });
  assert.equal(next.soul.id, trained.soul.id);
  assert.equal(next.soul.xp, trained.soul.xp);
  assert.deepEqual(next.bodies[0], currentLife(dead));
  assert.equal(currentLife(next).ageDays, 0);
  assert.equal(currentLife(next).strength, 0);
  assert.throws(() => command(next, { type: 'train', days: 1 }), /adulthood/);
  assert.equal(currentLife(command(wait(next, 16 * 365), { type: 'train', days: 1 })).strength, 1);
  assert.deepEqual(await importSave(await exportSave(next)), next);
});

test('trained strength stays with departed bodies and vessels are inherited only after arrival', () => {
  const trained = command(create(), { type: 'train', days: 200 });
  const before = command(trained, { type: 'fork' });
  const modern = command(before, { type: 'travel', world: 'modern' });
  const galactic = command(modern, { type: 'travel', world: 'galactic' });
  assert.equal(galactic.soul.xp, trained.soul.xp);
  assert.equal(galactic.bodies[0].strength, currentLife(trained).strength);
  assert.ok(currentLife(galactic).strength < galactic.bodies[0].strength);
  assert.throws(() => command(galactic, { type: 'travel', world: 'modern' }), /already used/);
  assert.throws(() => command(command(galactic, { type: 'fork' }), { type: 'travel', world: 'modern' }), /already used/);
  assert.equal(command(command(galactic, { type: 'switch', id: 'root' }), { type: 'travel', world: 'modern' }).soul.life, 4);
  const left = galactic.bodies[0];
  const expired = wait(galactic, left.lifespan - left.ageDays);
  assert.equal(expired.bodies[0].death.branch, modern.active);
  assert.equal(expired.soul.memories.length, galactic.soul.memories.length);
});

test('v1 keeps historical records and deterministically initializes only the known body', () => {
  const { bodies, ...shared } = command(create(33), { type: 'fork' });
  const legacy = { ...shared, version: 1,
    soul: { ...shared.soul, life: 2, xp: 30, memories: [{ branch: 'root', world: 'modern', day: 0 }] } };
  const decoded = importLegacy(JSON.stringify(legacy));
  assert.deepEqual(decoded.branches, legacy.branches);
  assert.deepEqual(decoded.soul, legacy.soul);
  assert.deepEqual(decoded, importLegacy(JSON.stringify(legacy)));
  assert.equal(decoded.bodies.length, 1);
  assert.equal(currentLife(decoded).number, 2);
  assert.equal(currentLife(decoded).entry, 'legacy');
});
