import { z } from 'zod';
import type { GameEvent } from '../simulation/schema.ts';

const signed = z.number().int().min(-100).max(100);
const positive = z.number().int().min(0).max(100);
const kinds = ['help', 'challenge', 'shared_work', 'social_dispute', 'mentorship', 'household_formed'] as const;
const edge = z.object({
  trust: signed, friendship: signed, respect: signed, loyalty: positive, rivalry: positive, hostility: positive,
});
export const socialSchema = z.object({
  resident: z.record(z.string(), z.object({
    ties: z.record(z.string(), edge),
    knowledge: z.number().int().nonnegative(),
    memories: z.array(z.object({
      id: z.string(), about: z.string(), day: z.number().int().nonnegative(), kind: z.enum(kinds),
    })).max(12),
  })),
});
export type Social = z.infer<typeof socialSchema>;
type Edge = z.infer<typeof edge>;
type Kind = typeof kinds[number];

const changes: Record<Kind, [number[], number[]]> = {
  help: [[18, 12, 8, 5, -3, -8], []],
  challenge: [[-18, -9, 2, -5, 12, 10], []],
  shared_work: [[7, 6, 4, 2, -3, -3], [9, 6, 5, 2, -3, -3]],
  social_dispute: [[-12, -8, -3, -3, 9, 10], [-8, -6, -2, -2, 7, 6]],
  mentorship: [[7, 4, 3, 2, -2, -3], [12, 5, 14, 6, -4, -4]],
  household_formed: [[8, 8, 3, 12, -3, -4], [8, 8, 3, 12, -3, -4]],
};
const axes = ['trust', 'friendship', 'respect', 'loyalty', 'rivalry', 'hostility'] as const;

export function initialSocial(realm: string): Social {
  const ids = [realm + ':hero', realm + ':rival'];
  const neutral = (): Edge => ({ trust: 0, friendship: 0, respect: 0, loyalty: 0, rivalry: 0, hostility: 0 });
  return { resident: Object.fromEntries(ids.map((id, i) => [id, {
    ties: { player: neutral(), [ids[1 - i]]: neutral() }, knowledge: 0, memories: [],
  }])) };
}

// Both views record the same causal incident, but appraise it independently.
export function remember(social: Social, event: GameEvent) {
  if (!Object.hasOwn(changes, event.type)) return;
  const kind = event.type as Kind;
  const first = event.data.npc;
  const second = event.data.partner ?? 'player';
  if (!first || !Object.hasOwn(social.resident, first)) return;
  const record = (id: string, about: string, deltas: number[]) => {
    const resident = social.resident[id];
    const relation = resident.ties[about];
    axes.forEach((axis, i) => {
      const min = i < 3 ? -100 : 0;
      relation[axis] = Math.min(100, Math.max(min, relation[axis] + deltas[i]));
    });
    resident.memories.push({ id: event.id, about, day: event.day, kind });
    if (resident.memories.length > 12) resident.memories.shift();
  };
  const [firstDelta, secondDelta] = changes[kind];
  record(first, second, firstDelta);
  if (second === 'player') return;
  record(second, first, secondDelta);
  if (kind === 'mentorship') social.resident[second].knowledge += 2;
}
