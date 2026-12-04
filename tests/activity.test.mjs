import assert from 'node:assert/strict';
import { test } from 'node:test';
import { command, create } from '../packages/simulation/index.ts';
import { importLegacy } from '../packages/persistence/index.ts';
import { tickActivity } from '../packages/ai/activity.ts';

const wait = (state, days) => command(state, { type: 'advance', days });

test('resources, fatigue and settlement conditions govern decisions and costs', () => {
  const actor = { id: 'arcane:hero', skill: 10, activity: { provisions: 6, fatigue: 0, discipline: 4, thrift: 0 } };
  const supported = structuredClone(actor);
  tickActivity(actor, 30, 1, 'ordinary');
  tickActivity(supported, 30, 1, 'accord');
  assert.equal(actor.activity.last.action, 'train');
  assert.equal(actor.activity.provisions, 4);
  assert.equal(supported.activity.provisions, 5);
  assert.ok(actor.skill > 10);
  actor.activity.fatigue = 85;
  tickActivity(actor, 60, 1, 'ordinary');
  assert.equal(actor.activity.last.action, 'recover');
  assert.equal(actor.activity.fatigue, 40);
  actor.activity.provisions = 0;
  actor.activity.fatigue = 20;
  tickActivity(actor, 90, 1, 'crisis');
  assert.equal(actor.activity.last.action, 'work');
  assert.equal(actor.activity.provisions, 2);
});

test('NPCs condition independently in inactive realms and can surpass a stationary player', () => {
  const initial = command(create(33), { type: 'train', days: 30 });
  const settled = wait(initial, 1800);
  const player = settled.bodies.at(-1);
  const residents = settled.branches.root.worlds.divine.npcs;
  assert.ok(residents.some(resident => resident.skill > player.strength));
  assert.equal(player.strength, initial.bodies.at(-1).strength);
  assert.equal(residents[0].activity.last.day, 1830);
});

test('an accord changes only the local timeline economy and replays consistently across time batches', () => {
  const fork = command(create(4), { type: 'fork' });
  const aided = command(fork, { type: 'intervene', id: 'arcane:hero', action: 'help' });
  const end = wait(aided, 630);
  assert.deepEqual(end, wait(wait(aided, 213), 417));
  assert.notDeepEqual(end.branches.root.worlds.arcane.npcs[0].activity,
    end.branches[end.active].worlds.arcane.npcs[0].activity);
  assert.deepEqual(end.branches.root.worlds.modern.npcs, end.branches[end.active].worlds.modern.npcs);
});

test('v2 migration preserves accumulated skill and resets only previously untracked activity', () => {
  const state = wait(create(20), 180);
  const old = structuredClone(state);
  old.version = 2;
  for (const world of Object.values(old.branches.root.worlds)) {
    for (const resident of world.npcs) delete resident.activity;
  }
  const payload = JSON.stringify(old);
  const migrated = importLegacy(payload);
  assert.equal(migrated.version, 17);
  assert.equal(migrated.branches.root.worlds.arcane.npcs[0].skill, state.branches.root.worlds.arcane.npcs[0].skill);
  assert.equal(migrated.branches.root.worlds.arcane.npcs[0].activity.last, undefined);
  assert.deepEqual(migrated, importLegacy(payload));
  assert.throws(() => {
    const impossible = structuredClone(state);
    impossible.branches.root.worlds.arcane.npcs[0].activity.last.day = 210;
    importLegacy(JSON.stringify(impossible));
  }, /Invalid NPC activity/);
});

test('a greeting recalls aid only in the history where it happened', async () => {
  const { localGreeting } = await import('../packages/ai/dialogue.ts');
  const fork = command(create(), { type: 'fork' });
  const helped = command(fork, { type: 'intervene', id: 'arcane:hero', action: 'help' });
  assert.match(localGreeting(helped, 'arcane:hero'), /remember your help/);
  assert.doesNotMatch(localGreeting(command(helped, { type: 'switch', id: 'root' }), 'arcane:hero'), /remember your help/);
});
