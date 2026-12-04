import type { Wage } from '../resources/granary.ts';
import { provisionChange } from '../resources/inventory.ts';
import { z } from 'zod';
import { draw } from '../souls/index.ts';

export const activitySchema = z.object({
  provisions: z.number().int().min(0).max(12),
  fatigue: z.number().int().min(0).max(100),
  discipline: z.number().int().min(0).max(4),
  thrift: z.number().int().min(0).max(4),
  last: z.object({
    day: z.number().int().positive().multipleOf(30),
    action: z.enum(['work', 'train', 'recover']),
  }).optional(),
});

type Activity = z.infer<typeof activitySchema>;
type Character = { id: string; skill: number; activity: Activity };
type Conditions = 'ordinary' | 'accord' | 'crisis';

export function initialActivity(seed: number, id: string): Activity {
  const traits = draw(seed, `npc-personality:${id}`);
  return { provisions: 2, fatigue: 0, discipline: traits % 5, thrift: (traits >>> 8) % 5 };
}

export function tickActivity(character: Character, day: number, seed: number, conditions: Conditions, funding?: Wage) {
  const needs = character.activity;
  const wage = conditions === 'crisis' ? 2 : 3;
  const tuition = conditions === 'accord' ? 1 : 2;
  const candidates = [
    { action: 'recover', score: needs.fatigue * 2 - 30 },
    { action: 'work', score: needs.fatigue <= 78 && needs.provisions < 12 && (funding?.available() ?? wage) > 0
      ? 70 - 7 * needs.provisions - needs.fatigue + 3 * needs.thrift : -Infinity },
    { action: 'train', score: needs.provisions >= tuition && needs.fatigue <= 66
      ? 42 + 5 * needs.discipline - needs.fatigue : -Infinity },
  ] as const;
  // Earlier entries win ties, so resting takes precedence over equal utility.
  const { action } = candidates.reduce((best, candidate) => candidate.score > best.score ? candidate : best);
  switch (action) {
    case 'recover':
      needs.fatigue = Math.max(0, needs.fatigue - 45);
      break;
    case 'work':
      if (funding) funding.pay(needs, wage);
      else provisionChange(needs, Math.min(12 - needs.provisions, wage));
      needs.fatigue += 22;
      break;
    case 'train':
      provisionChange(needs, -tuition);
      needs.fatigue += 34;
      character.skill += 6 + draw(seed, `npc-training:${character.id}:${day}`) % 5;
      break;
  }
  needs.last = { day, action };
}
