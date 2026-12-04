import { z } from 'zod';
import { activitySchema, initialActivity, tickActivity } from '../ai/activity.ts';
import type { Dependent } from './household.ts';
import { draw, daysPerYear } from '../souls/index.ts';

const integer = z.number().int().nonnegative();
export const residentSchema = z.object({
  id: z.string(),
  physicalId: z.string(),
  birthDay: z.number().int(),
  species: z.string(),
  lifespan: integer.positive(),
  occupation: z.string(),
  education: integer,
  skill: integer,
  activity: activitySchema,
  separated: z.boolean(),
  died: integer.optional(),
});

export type Resident = z.infer<typeof residentSchema>;

const profiles: Readonly<Record<string, readonly [string, number, string, string]>> = {
  shinobi: ['Human', 81, 'Ferry clerk', 'Boundary surveyor'],
  modern: ['Human', 84, 'Quay courier', 'Plant technician'],
  arcane: ['Human', 79, 'Archive runner', 'Restoration scholar'],
  immortal: ['Terrace-born', 132, 'Canal keeper', 'Terrace instructor'],
  awakening: ['Human', 82, 'Supply porter', 'Rescue coordinator'],
  galactic: ['Driftborn', 109, 'Berth clerk', 'Navigation analyst'],
  divine: ['Threshold spirit', 230, 'Petition usher', 'Registry examiner'],
};

export function promote(seed: number, realm: string, dependent: Dependent, education: number): Resident {
  const id = `resident:${dependent.id}`;
  const [species, years, trade, scholarly] = profiles[realm];
  const personality = initialActivity(seed, id);
  return {
    id,
    physicalId: `body:${id}`,
    birthDay: dependent.admitted - 2 * daysPerYear,
    species,
    lifespan: (years + draw(seed, `lifespan:${id}`) % 9) * daysPerYear,
    occupation: education >= 6 ? scholarly : trade,
    education,
    skill: education,
    activity: personality,
    separated: false,
  };
}

export function workResident(resident: Resident, day: number, seed: number,
  conditions: Parameters<typeof tickActivity>[3], funding?: Parameters<typeof tickActivity>[4]) {
  tickActivity(resident, day, seed, conditions, funding);
}
