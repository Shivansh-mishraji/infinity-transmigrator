import { activitySchema, initialActivity } from '../ai/activity.ts';
import { z } from 'zod';
import { isWalkable } from '../../content/worlds/terrain.ts';
import { makeLife } from '../souls/index.ts';
import { worlds } from '../../content/worlds/index.ts';

const count = z.number().int().nonnegative();
const branchId = z.string().regex(/^(root|t[1-9]\d*)$/);
const eventId = z.string().regex(/^e[1-9]\d*$/);
const realm = z.enum(worlds.map(world => world.id));
const npc = z.object({
  id: z.string(), name: z.string(), age: count, skill: count, alive: z.boolean(),
  trust: z.number().int(), goal: z.string(), biography: z.string(),
  lastCause: eventId.optional(), activity: activitySchema.optional(),
});
const incident = z.object({
  id: eventId, day: count, world: realm,
  type: z.enum(['arrival', 'help', 'challenge', 'reincarnation', 'death', 'body_departure', 'body_death',
    'rising_tension', 'negotiated_alliance', 'faction_split', 'crisis_averted', 'crisis']),
  data: z.object({
    summary: z.string().optional(), life: count.min(1).optional(), npc: z.string().optional(), story: z.string().optional(), crisis: z.string().optional(),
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
const sharedState = z.object({ seed: z.number().int(), seq: count, active: branchId, world: realm,
  soul: z.object({
    id: z.literal('player'), xp: count, life: count.min(1),
    memories: z.array(z.object({ branch: branchId, world: realm, day: count })),
  }),
  branches: z.record(branchId, branch),
});

function validateHistory(state: z.infer<typeof sharedState>, ctx: z.RefinementCtx) {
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
}

const endpoint = z.object({ branch: branchId, day: count, event: eventId });
const life = z.object({
  number: count.min(1), branch: branchId, world: realm, enteredDay: count,
  entry: z.enum(['initial', 'legacy', 'reincarnation', 'transmigration']),
  ageDays: count, lifespan: count.min(1), strength: count,
  departure: endpoint.optional(), death: endpoint.optional(),
});

const legacySchema = sharedState.extend({ version: z.literal(1) }).superRefine(validateHistory);
const bodyState = sharedState.extend({ bodies: z.array(life).min(1) });
type BodyState = z.infer<typeof bodyState>;

function validateBodies(state: BodyState, ctx: z.RefinementCtx) {
  validateHistory(state, ctx);
  for (const [index, body] of state.bodies.entries()) {
    const active = index === state.bodies.length - 1;
    const entry = state.branches[body.branch];
    const previous = state.bodies[index - 1];
    if (!entry || entry.day < body.enteredDay || body.ageDays > body.lifespan ||
        (body.ageDays === body.lifespan) !== Boolean(body.death) ||
        (previous && previous.number + 1 !== body.number) ||
        (active && (body.number !== state.soul.life || body.world !== state.world || body.departure)) ||
        (!active && !body.departure && !body.death)) {
      ctx.addIssue({ code: 'custom', message: 'Invalid physical life history' });
    }
    for (const [point, type] of [[body.departure, 'body_departure'], [body.death, 'body_death']] as const) {
      if (!point) continue;
      if (!state.branches[point.branch]?.events.some(event =>
        event.id === point.event && event.day === point.day && event.type === type &&
        event.world === body.world && event.data.life === body.number)) {
        ctx.addIssue({ code: 'custom', message: 'Missing physical life event' });
      }
    }
  }
}

const legacyBodies = bodyState.extend({ version: z.literal(2) }).superRefine(validateBodies);
const currentSchema = bodyState.extend({ version: z.literal(3) }).superRefine((state, ctx) => {
  validateBodies(state, ctx);
  for (const timeline of Object.values(state.branches)) {
    for (const world of Object.values(timeline.worlds)) {
      if (world.npcs.some(npc => !npc.activity || (npc.activity.last?.day ?? 0) > timeline.day)) {
        ctx.addIssue({ code: 'custom', message: 'Invalid NPC activity or date' });
      }
    }
  }
});

function migrateActivity(state: BodyState): GameState {
  for (const timeline of Object.values(state.branches)) {
    for (const world of Object.values(timeline.worlds)) {
      for (const npc of world.npcs) npc.activity = initialActivity(state.seed, npc.id);
    }
  }
  return { ...state, version: 3 };
}

export const gameSchema = currentSchema;

export function parseGame(value: unknown): GameState {
  if (typeof value === 'object' && value !== null && 'version' in value && value.version === 1) {
    const old = legacySchema.parse(value);
    return migrateActivity({
      ...old,
      bodies: [makeLife(old.seed, old.soul.life, old.active, old.world, old.branches[old.active].day, 'legacy')],
    });
  }
  if (typeof value === 'object' && value !== null && 'version' in value && value.version === 2) {
    return migrateActivity(legacyBodies.parse(value));
  }
  return gameSchema.parse(value);
}


export type GameState = z.infer<typeof gameSchema>;
export type Timeline = GameState['branches'][string];
export type GameEvent = Timeline['events'][number];

export type Life = z.infer<typeof life>;
