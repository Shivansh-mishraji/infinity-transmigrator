import { provisionChange, transferProvisions } from '../resources/inventory.ts';
import { z } from 'zod';
import { activitySchema, initialActivity, tickActivity } from '../ai/activity.ts';
import type { GameEvent } from '../simulation/schema.ts';
import { draw, daysPerYear } from '../souls/index.ts';

type Conditions = Parameters<typeof tickActivity>[3];
const count = z.number().int().nonnegative();
const genes = z.tuple([count.max(100), count.max(100), count.max(100), count.max(100)]);
const personSchema = z.object({
  id: z.string(), born: z.number().int(), parents: z.array(z.string()).max(2), genome: genes,
  cohort: count, generation: count, established: count, adoptive: z.string().optional(), died: count.optional(), skill: count,
  activity: activitySchema.omit({ last: true }),
});
export const populationSchema = z.object({ active: z.array(personSchema).max(10), archive: z.array(personSchema) });
export type Population = z.infer<typeof populationSchema>;
type Person = z.infer<typeof personSchema>;
type Emit = (type: GameEvent['type'], data: GameEvent['data'], parents?: string[]) => string;

const laws: Readonly<Record<string, readonly [number, number, number, string]>> = {
  shinobi: [18, 42, 78, 'Reedbank villages'],
  modern: [18, 42, 83, 'Quay commuter settlements'],
  arcane: [18, 44, 84, 'Upper Vesper valley'],
  immortal: [22, 90, 140, 'Cloudstep terraces'],
  awakening: [18, 44, 80, 'Riftwatch uplands'],
  galactic: [21, 60, 105, 'Lys Drift outer stations'],
  divine: [24, 120, 190, 'Equinox outer courts'],
};
export const emptyPopulation = (): Population => ({ active: [], archive: [] });

function genome(seed: number, id: string, parents: Person[]): Person['genome'] {
  const loci = [0, 1, 2, 3] as const;
  return loci.map(index => {
    const drawValue = draw(seed, `fictional-locus:${id}:${index}`);
    if (!parents.length) return drawValue % 101;
    const parent = parents[(drawValue >>> 8) % 2];
    return Math.min(100, Math.max(0, parent.genome[index] + (drawValue >>> 16) % 7 - 3));
  }) as Person['genome'];
}

function individual(seed: number, id: string, day: number, parents: Person[], cohort: number, maturity: number): Person {
  const born = parents.length ? day : day - (maturity + 2) * daysPerYear;
  return {
    id, born, parents: parents.map(parent => parent.id), genome: genome(seed, id, parents),
    generation: parents.length ? Math.max(...parents.map(parent => parent.generation)) + 1 : 0,
    cohort, established: day, skill: 0,
    activity: { ...initialActivity(seed, id), provisions: parents.length ? 0 : 5 },
  };
}

export function tickPopulation(population: Population, realm: string, day: number, seed: number,
  conditions: Conditions, emit: Emit, funding?: Parameters<typeof tickActivity>[4]) {
  const [maturity, fertility, lifespan, catchment] = laws[realm];
  const age = (person: Person) => Math.floor((day - person.born) / daysPerYear);
  const dead = population.active.filter(person => age(person) >= lifespan + Math.floor(person.genome[0] / 25));
  population.active = population.active.filter(person => !dead.includes(person));
  const owned = new Map(population.active.map(person => [person.id, person]));
  for (const person of dead) {
    person.died = day;
    const death = emit('population_death', { npc: person.id }, [person.id]);
    const beneficiary = population.active.find(child => child.parents.includes(person.id) && child.activity.provisions < 12);
    if (beneficiary && person.activity.provisions > 0) {
      const amount = Math.min(person.activity.provisions, 12 - beneficiary.activity.provisions);
      transferProvisions(person.activity, beneficiary.activity, amount);
      emit('estate_provisions', { npc: person.id, partner: beneficiary.id, amount }, [death, beneficiary.id]);
    }
    population.archive.push(person);
  }

  for (const person of population.active) {
    if (age(person) < maturity) {
      if (!person.adoptive && person.parents.every(id => !owned.has(id))) {
        const sponsor = population.active.find(adult => age(adult) >= maturity &&
          adult.activity.provisions >= 6 && adult.activity.discipline >= 2 &&
          !population.active.some(child => child.adoptive === adult.id));
        if (sponsor) {
          provisionChange(sponsor.activity, -2);
          person.adoptive = sponsor.id;
          emit('population_adoption', { npc: person.id, partner: sponsor.id }, [person.id, sponsor.id]);
        }
      }
      const guardian = [...person.parents, person.adoptive].map(id => id && owned.get(id))
        .find(parent => parent && parent.activity.provisions > 3);
      if (guardian) {
        provisionChange(guardian.activity, -1);
        if (conditions === 'accord') person.skill++;
      }
      continue;
    }
    const actor = { ...person, activity: { ...person.activity } };
    tickActivity(actor, day, seed, conditions, funding);
    person.skill = actor.skill;
    const { provisions, fatigue } = actor.activity;
    // Activity is sampled yearly here. A long rest between decisions clears accumulated fatigue.
    person.activity.provisions = provisions;
    person.activity.fatigue = Math.max(0, fatigue - 22);
  }
  if (conditions === 'crisis') return;
  // The route carries at most one adult per year and only fills vacant starter housing.
  if (population.active.filter(person => age(person) >= maturity && age(person) <= fertility).length < 6 &&
      population.active.length < 8) {
    const id = emit('population_arrival', { summary: `A household settler arrives from ${catchment}.` });
    const majority = population.active.filter(person => person.cohort === 0).length >
      population.active.filter(person => person.cohort === 1).length;
    population.active.push(individual(seed, id, day, [], majority ? 1 : 0, maturity));
  }
  if (population.active.length >= 10) return;
  const eligible = population.active.filter(person => person.established < day && age(person) >= maturity && age(person) <= fertility &&
    person.activity.provisions >= 5 && person.activity.discipline + person.activity.thrift >= 2)
    .sort((a, b) => b.generation - a.generation);
  const ancestors = new Map([...population.active, ...population.archive].map(person => [person.id, person]));
  const closeKin = (a: Person, b: Person) => {
    const near = (person: Person) => new Set([person.id, ...person.parents,
      ...person.parents.flatMap(id => ancestors.get(id)?.parents ?? [])]);
    const other = near(b);
    return [...near(a)].some(id => other.has(id));
  };
  for (const first of eligible) {
    const second = eligible.find(person => person.cohort !== first.cohort && !closeKin(first, person) &&
      !population.active.some(child => age(child) < 3 &&
        (child.parents.includes(first.id) || child.parents.includes(person.id))));
    if (!second) continue;
    const parents = [first, second];
    for (const parent of parents) provisionChange(parent.activity, -3);
    const id = emit('population_birth', { npc: first.id, partner: second.id }, parents.map(parent => parent.id));
    population.active.push(individual(seed, id, day, parents, draw(seed, id) % 2, maturity));
    return;
  }
}

export function validPopulation(population: Population, realm: string, day: number, seed: number,
  events: readonly GameEvent[]): boolean {
  const members = [...population.active, ...population.archive];
  const index = new Map(members.map(person => [person.id, person]));
  const localEvents = events.filter(event => event.world === realm);
  const archived = new Set(population.archive);
  const origins = localEvents.filter(event => event.type === 'population_birth' || event.type === 'population_arrival');
  const deaths = localEvents.filter(event => event.type === 'population_death');
  if (index.size !== members.length || origins.length !== members.length || deaths.length !== population.archive.length) return false;
  const originIndex = new Map(origins.map(event => [event.id, event]));
  const deathIndex = new Map(deaths.map(event => [event.data.npc, event]));
  const adoptions = localEvents.filter(event => event.type === 'population_adoption');
  const adoptionIndex = new Map(adoptions.map(event => [event.data.npc, event]));
  const estates = localEvents.filter(event => event.type === 'estate_provisions');
  if (adoptionIndex.size !== adoptions.length || new Set(estates.map(event => event.data.npc)).size !== estates.length ||
      estates.some(event => {
        const death = deathIndex.get(event.data.npc);
        const child = index.get(event.data.partner ?? '');
        return !death || !child || !event.data.amount || event.day !== death.day ||
          !event.parents.includes(death.id) || !event.parents.includes(child.id) ||
          !child.parents.includes(event.data.npc ?? '');
      })) return false;
  const [maturity, fertility, lifespan] = laws[realm];
  return members.every(person => {
    const origin = originIndex.get(person.id);
    const death = deathIndex.get(person.id);
    if (!origin || person.cohort > 1 || person.established !== origin.day || origin.day > day ||
        archived.has(person) !== Boolean(death) ||
        person.died !== death?.day ||
        (death && (!death.parents.includes(person.id) ||
          death.day < person.born + (lifespan + Math.floor(person.genome[0] / 25)) * daysPerYear))) return false;
    const adoption = adoptionIndex.get(person.id);
    const adopter = index.get(person.adoptive ?? '');
    if (Boolean(adoption) !== Boolean(person.adoptive) ||
        (adoption && (!adopter || adopter.id === person.id || adopter.id !== adoption.data.partner ||
          !adoption.parents.includes(adopter.id) || !adoption.parents.includes(person.id) ||
          adoption.day >= person.born + maturity * daysPerYear ||
          adoption.day < adopter.born + maturity * daysPerYear))) return false;
    if (origin.type === 'population_arrival') return person.parents.length === 0 &&
      person.born === origin.day - (maturity + 2) * daysPerYear && person.generation === 0 &&
      person.genome.every((value, i) => value === genome(seed, person.id, [])[i]);
    if (person.born !== origin.day || person.parents.length !== 2 || person.parents[0] === person.parents[1] ||
        person.parents[0] !== origin.data.npc || person.parents[1] !== origin.data.partner ||
        person.parents.some(id => !origin.parents.includes(id))) return false;
    const parents = person.parents.map(id => index.get(id));
    if (!parents.every((parent): parent is Person => Boolean(parent) &&
      parent!.established < person.established &&
      person.born >= parent!.born + maturity * daysPerYear &&
      person.born < parent!.born + (fertility + 1) * daysPerYear &&
      (parent!.died === undefined || parent!.died > person.born))) return false;
    return parents[0].cohort !== parents[1].cohort &&
      person.generation === Math.max(...parents.map(parent => parent.generation)) + 1 &&
      person.genome.every((value, i) => value === genome(seed, person.id, parents)[i]);
  });
}
