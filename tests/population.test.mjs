import { test } from 'node:test';
import assert from 'node:assert/strict';
import { command, create } from '../packages/simulation/index.ts';
import { importLegacy, exportSave, importSave } from '../packages/persistence/index.ts';
import { emptyPopulation, tickPopulation, validPopulation } from '../packages/families/population.ts';

const aid = s => command(s, { type: 'intervene', action: 'help', id: 'arcane:hero' });
const wait = (s, days) => command(s, { type: 'advance', days });
const population = (s, id = s.active) => s.branches[id].worlds.arcane.population;

test('funded settlements form successive generations and sustain a bounded population beyond a century', async () => {
  let state = aid(create(41));
  for (let i = 0; i < 28; i++) state = wait(state, 3650);
  const { active, archive } = population(state);
  assert.ok(active.length > 0 && active.length <= 10);
  const individuals = [...active, ...archive];
  assert.ok(individuals.some(person => person.generation >= 3));
  assert.ok(individuals.some(person => person.generation >= 2 && person.skill > 0));
  assert.deepEqual(await importSave(await exportSave(state)), state);
});

test('forks preserve founder identity and isolate demographic decline and births', () => {
  const founded = wait(aid(create(41)), 3650);
  const fork = command(founded, { type: 'fork' });
  const savedFounder = population(fork, 'root').active[0].id;
  assert.equal(population(fork).active[0].id, savedFounder);
  const end = wait(fork, 3650);
  const parentBirths = new Set(end.branches.root.events.filter(e => e.type === 'population_birth' && e.day > 3650).map(e => e.id));
  const childBirths = end.branches[end.active].events.filter(e => e.type === 'population_birth' && e.day > 3650);
  assert.ok(parentBirths.size > 0 && childBirths.length > 0);
  assert.ok(childBirths.every(event => !parentBirths.has(event.id)));
  assert.deepEqual(wait(wait(fork, 1621), 2029), end);
  let adverse = create(41);
  for (let i = 0; i < 11; i++) adverse = wait(adverse, 3650);
  assert.equal(population(adverse).active.length, 0);
});

test('save migration preserves the previous roster and rejects cyclic or falsified parentage', () => {
  const old = structuredClone(create());
  old.version = 6;
  for (const world of Object.values(old.branches.root.worlds)) delete world.population;
  const migrated = importLegacy(JSON.stringify(old));
  assert.equal(migrated.version, 16);
  assert.deepEqual(migrated.branches.root.worlds.arcane.npcs, old.branches.root.worlds.arcane.npcs);
  const state = wait(aid(migrated), 3650);
  const child = population(state).active.find(person => person.parents.length);
  const wrong = structuredClone(state);
  population(wrong).active.find(person => person.id === child.id).parents[0] = child.id;
  assert.throws(() => importLegacy(JSON.stringify(wrong)), /Invalid population lineage/);
  assert.deepEqual(importLegacy(JSON.stringify(state)), state);
});

test('estate settlement records one bounded provision transfer per death', () => {
  let sequence = 0;
  let day = 0;
  const events = [];
  const emit = (type, data, parents = []) => {
    const id = 'e' + ++sequence;
    events.push({ id, type, data, parents, day, world: 'arcane' });
    return id;
  };
  const population = emptyPopulation();
  for (let year = 1; year <= 200; year++) {
    day = year * 365;
    tickPopulation(population, 'arcane', day, 41, 'accord', emit);
  }
  assert.equal(validPopulation(population, 'arcane', day, 41, events), true);
  const estate = events.filter(event => event.type === 'estate_provisions');
  assert.ok(estate.length > 0);
  assert.equal(new Set(estate.map(event => event.data.npc)).size, estate.length);
  assert.ok(estate.every(event => event.data.amount > 0 && event.data.amount <= 12));
  assert.equal(validPopulation(population, 'arcane', day, 41, [...events, estate[0]]), false);
  const forged = structuredClone(population);
  if (forged.active.length) forged.active[0].genome[0] = (forged.active[0].genome[0] + 1) % 101;
  assert.equal(validPopulation(forged, 'arcane', 200 * 365, 41, events), false);
});
