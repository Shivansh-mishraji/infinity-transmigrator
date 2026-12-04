import { test } from 'node:test';
import assert from 'node:assert/strict';
import { command, create } from '../packages/simulation/index.ts';
import { importLegacy, exportSave, importSave } from '../packages/persistence/index.ts';

const realm = state => state.branches[state.active].worlds.arcane;
const advance = (state, days) => command(state, { type: 'advance', days });
const act = (state, action) => command(state, { type: 'intervene', id: 'arcane:hero', action });

test('assistance and disputes lead to different future relationships on isolated timelines', async () => {
  const fork = command(act(create(), 'help'), { type: 'fork' });
  const disputed = act(act(fork, 'challenge'), 'challenge');
  const later = advance(disputed, 540);
  const root = command(later, { type: 'switch', id: 'root' });
  const favorable = realm(root).social.resident['arcane:hero'];
  const adverse = realm(later).social.resident['arcane:hero'];
  assert.ok(favorable.ties['arcane:rival'].trust > adverse.ties['arcane:rival'].trust);
  assert.ok(adverse.ties.player.hostility > favorable.ties.player.hostility);
  assert.ok(later.branches[later.active].events.some(event => event.type === 'social_dispute'));
  assert.ok(root.branches.root.events.some(event => event.type === 'household_formed' && event.world === 'arcane'));
  assert.equal(realm(later).household, undefined);
  assert.deepEqual(later, advance(advance(disputed, 221), 319));
  assert.deepEqual(await importSave(await exportSave(later)), later);
});

test('knowledge transfer is directional and references a joint incident', () => {
  const state = advance(act(create(), 'help'), 480);
  const memory = state.branches.root.events.find(event => event.type === 'mentorship' && event.world === 'arcane');
  assert.ok(memory);
  const residents = realm(advance(act(create(), 'help'), memory.day)).social.resident;
  assert.ok(residents[memory.data.partner].knowledge > 0);
  const [first, second] = Object.keys(residents);
  assert.notEqual(residents[first].ties[second].trust, residents[second].ties[first].trust);
  assert.ok(memory.parents.length > 0);
});

test('v3 rebuilds memories using old interventions and v4 rejects fabricated references', () => {
  const prior = act(create(), 'help');
  prior.version = 3;
  for (const world of Object.values(prior.branches.root.worlds)) delete world.social;
  const migrated = importLegacy(JSON.stringify(prior));
  assert.equal(migrated.version, 17);
  const hero = realm(migrated).social.resident['arcane:hero'];
  assert.equal(hero.memories[0].id, prior.branches.root.events[0].id);
  hero.memories[0].id = 'e999';
  assert.throws(() => importLegacy(JSON.stringify(migrated)), /Social state does not match/);
});
