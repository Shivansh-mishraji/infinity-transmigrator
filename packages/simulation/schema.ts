import { z } from 'zod';
import { isWalkable } from '../../content/worlds/terrain.ts';
import { worlds } from '../../content/worlds/index.ts';

const count = z.number().int().nonnegative();
const branchId = z.string().regex(/^(root|t[1-9]\d*)$/);
const eventId = z.string().regex(/^e[1-9]\d*$/);
const realm = z.enum(worlds.map(world => world.id));
const npc = z.object({
  id: z.string(), name: z.string(), age: count, skill: count, alive: z.boolean(),
  trust: z.number().int(), goal: z.string(), biography: z.string(),
  lastCause: eventId.optional(),
});
const incident = z.object({
  id: eventId, day: count, world: realm,
  type: z.enum(['arrival', 'help', 'challenge', 'reincarnation', 'death',
    'rising_tension', 'negotiated_alliance', 'faction_split', 'crisis_averted', 'crisis']),
  data: z.object({
    npc: z.string().optional(), story: z.string().optional(), crisis: z.string().optional(),
    actor: z.string().nullable().optional(),
  }),
  parents: z.array(eventId).max(2),
});
const branch = z.object({
  id: branchId, parent: branchId.nullable(), forkDay: count, day: count,
  events: z.array(incident),
  worlds: z.record(realm, z.object({
    position: z.object({ x: count, y: count }).refine(
      ({ x, y }) => isWalkable(x, y), 'Position is outside walkable terrain',
    ).optional(),
    stage: count.max(3), npcs: z.tuple([npc, npc]), lastEvent: eventId.optional(),
  })),
});
export const gameSchema = z.object({
  version: z.literal(1), seed: z.number().int(), seq: count, active: branchId, world: realm,
  soul: z.object({
    id: z.literal('player'), xp: count, life: count.min(1),
    memories: z.array(z.object({ branch: branchId, world: realm, day: count })),
  }),
  branches: z.record(branchId, branch),
}).superRefine((state, ctx) => {
  const invalid = (message: string) => ctx.addIssue({ code: 'custom', message });
  const exists = (id: string) => Object.hasOwn(state.branches, id);
  if (!exists('root') || !exists(state.active)) invalid('Missing root or active timeline');
  for (const memory of state.soul.memories) {
    if (!exists(memory.branch) || memory.day > state.branches[memory.branch].day) {
      invalid('Invalid memory timeline or date');
    }
  }
  const eventOwners = new Map<string, string>();
  for (const [id, timeline] of Object.entries(state.branches)) {
    const serial = (key: string) => key === 'root' ? 0 : Number(key.slice(1));
    const parent = timeline.parent && state.branches[timeline.parent];
    if (timeline.id !== id || serial(id) > state.seq || timeline.forkDay > timeline.day ||
        (id === 'root' ? timeline.parent !== null || timeline.forkDay !== 0 :
          !parent || serial(parent.id) >= serial(id) || timeline.forkDay > parent.day)) {
      invalid('Invalid timeline ancestry');
    }
    const earlier = new Set<string>();
    let previousDay = 0;
    for (const event of timeline.events) {
      const number = Number(event.id.slice(1));
      const signature = JSON.stringify(event);
      if (earlier.has(event.id) || number > state.seq || event.day < previousDay ||
          event.day > timeline.day || event.parents.some(cause => !earlier.has(cause)) ||
          (eventOwners.has(event.id) && eventOwners.get(event.id) !== signature)) {
        invalid('Invalid event history');
        break;
      }
      previousDay = event.day;
      eventOwners.set(event.id, signature);
      earlier.add(event.id);
    }
    for (const [world, instance] of Object.entries(timeline.worlds)) {
      if (instance.npcs[0].id !== world + ':hero' || instance.npcs[1].id !== world + ':rival' ||
          (instance.lastEvent && !earlier.has(instance.lastEvent)) ||
          instance.npcs.some(character => character.lastCause && !earlier.has(character.lastCause))) {
        invalid('Invalid world references');
      }
    }
  }
});

export type GameState = z.infer<typeof gameSchema>;
export type Timeline = GameState['branches'][string];
export type GameEvent = Timeline['events'][number];
