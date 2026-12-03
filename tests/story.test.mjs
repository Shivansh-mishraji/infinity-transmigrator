import { test } from 'node:test';
import assert from 'node:assert/strict';
import { command, create } from '../packages/simulation/index.ts';
import { arcs } from '../content/worlds/stories.ts';

test('all seven authored conflicts dispatch at their configured dates', () => {
  const state = command(create(), { type: 'advance', days: 540 });
  for (const [realm, arc] of Object.entries(arcs)) {
    const events = state.branches.root.events.filter(event => event.world === realm && event.data.story);
    assert.deepEqual(events.map(event => event.day), arc.days);
    assert.deepEqual(events.map(event => event.data.summary), [arc.warning, arc.rupture, arc.fallout]);
    assert.equal(events[2].parents[0], events[1].id);
  }
});

test('late support does not retroactively establish an accord and lost support invalidates it', () => {
  const advance = (state, days) => command(state, { type: 'advance', days });
  const help = state => command(state, { type: 'intervene', id: 'arcane:hero', action: 'help' });
  const late = advance(help(advance(create(), 180)), 90);
  const accord = advance(help(create()), 180);
  const withdrawn = command(accord, { type: 'intervene', id: 'arcane:hero', action: 'challenge' });
  for (const state of [late, advance(withdrawn, 90)]) {
    const last = state.branches.root.events.findLast(event => event.world === 'arcane');
    assert.equal(last.type, 'crisis');
    assert.equal(last.parents.length, 2);
    assert.match(state.branches.root.worlds.arcane.npcs[1].goal, /recovery/);
  }
  assert.equal(advance(accord, 90).branches.root.events.findLast(event => event.world === 'arcane').type, 'crisis_averted');
});

test('death of the galactic protagonist invalidates an established accord and is recorded as a cause', () => {
  const state = create(2, 'galactic');
  state.branches.root.worlds.galactic.npcs[0].age = 84;
  const help = current => command(current, { type: 'intervene', id: 'galactic:hero', action: 'help' });
  const end = command(help(help(state)), { type: 'advance', days: 450 });
  const events = end.branches.root.events.filter(event => event.world === 'galactic');
  const accord = events.find(event => event.type === 'negotiated_alliance');
  const death = events.find(event => event.type === 'death');
  assert.equal(events.at(-1).type, 'crisis');
  assert.deepEqual(events.at(-1).parents, [accord.id, death.id]);
  assert.equal(events.at(-1).data.actor, 'galactic:rival');
});
