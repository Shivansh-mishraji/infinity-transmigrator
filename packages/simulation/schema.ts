import {validateResidences} from './residence.ts';
import {profileSchema} from '../souls/profile.ts';
import {marketSchema,marketActionSchema,marketHistory} from '../resources/market.ts';
import {archiveSchema,archiveActionSchema,validateArchive,enemyIds} from '../combat/archive.ts';
import { freshMagic } from '../combat/magic.ts';
import { woodlandSchema, woodlandWalkable } from '../combat/woodland.ts';
import { granarySchema, initialGranary, initialRations } from '../resources/granary.ts';
import { initialInventory, inventoryHistory, inventorySchema, itemId, toolOperation,equipmentKind } from '../resources/inventory.ts';
import { emptyPopulation, populationSchema, validPopulation } from '../families/population.ts';
import { promote, residentSchema } from '../families/resident.ts';
import { traceDependent } from '../families/household.ts';
import { initialSocial, remember, socialSchema } from '../ai/social.ts';
import { activitySchema, initialActivity } from '../ai/activity.ts';
import { z } from 'zod';
import { isWalkable, realmWalkable, spawn } from '../../content/worlds/terrain.ts';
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
    'shared_work', 'social_dispute', 'mentorship', 'household_formed', 'dependent_joined', 'dependent_guardian', 'dependent_adult', 'ward_lesson','archive_event','archive_legacy','residence_claim','market_event', 'woodland_discovered', 'woodland_victory', 'woodland_loot', 'woodland_report', 'woodland_gather', 'woodland_heal', 'tool_transaction','equipment_wear','arrow_craft','arrow_shot','guard_practice','spell_cast','equipment_estate','equipment_will','equipment_inheritance', 'farm_shift', 'resource_transaction', 'population_arrival', 'population_birth', 'population_adoption', 'population_death', 'estate_provisions', 'resident_separated', 'resident_death', 'rising_tension', 'negotiated_alliance', 'faction_split', 'crisis_averted', 'crisis']),
  data: z.object({
    summary: z.string().optional(), life: count.min(1).optional(), npc: z.string().optional(), story: z.string().optional(), crisis: z.string().optional(),
    actor: z.string().nullable().optional(), partner: z.string().optional(), amount: count.max(12).optional(), item: itemId.optional(),
    operation: z.enum(['gather', 'deposit', 'withdraw', 'craft']).optional(), x: count.optional(), y: count.optional(), toolAction: toolOperation.optional(), tool: eventId.optional(),toolKind:equipmentKind.optional(),archiveAction:archiveActionSchema.optional(),marketAction:marketActionSchema.optional(),skillBonus:z.boolean().optional(),spell:z.enum(['ward','ember','mending']).optional(),
  }),
  parents: z.array(eventId).max(2),
});
const branch = z.object({
  id: branchId, parent: branchId.nullable(), forkDay: count, day: count,
  events: z.array(incident),
  worlds: z.record(realm, z.object({
    position: z.object({ x: count, y: count }).optional(),
    social: socialSchema.optional(), household: eventId.optional(),
    farmPouches: z.record(z.string().regex(/^[1-9]\d*$/), count.max(12)).optional(), woodland: woodlandSchema.optional(),archive:archiveSchema.optional(),market:marketSchema.optional(), granary: granarySchema.optional(), inventory: inventorySchema.optional(), population: populationSchema.optional(), resident: residentSchema.optional(), education: count.optional(), dependent: z.object({ id: eventId, guardian: z.string(), admitted: count, adult: z.boolean() }).optional(), stage: count.max(3), npcs: z.tuple([npc, npc]), lastEvent: eventId.optional(),
  })),
});
const sharedState = z.object({ seed: z.number().int(), seq: count, active: branchId, world: realm,
  soul: z.object({
    id: z.literal('player'), name:z.string().trim().min(1).max(40).optional(), xp: count, life: count.min(1), wardLesson: eventId.optional(),emberLesson:eventId.optional(),mendingLesson:eventId.optional(),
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
  ageDays: count, lifespan: count.min(1), strength: count,profile:profileSchema.optional(),
  departure: endpoint.optional(), death: endpoint.optional(), deathCause: z.literal('combat').optional(), independent: activitySchema.optional(),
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
        (body.deathCause ? !body.death || body.world !== 'arcane' || !state.branches[body.death.branch]?.events.some(incident =>
          incident.id === body.death?.event && ['Fell to the Bramble husk.','Fell within the Forgotten Archive.'].includes(incident.data.summary??'')) :
          (body.ageDays === body.lifespan) !== Boolean(body.death)) ||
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
function validateActivity(state: BodyState, ctx: z.RefinementCtx) {
  validateBodies(state, ctx);
  for (const timeline of Object.values(state.branches)) {
    for (const world of Object.values(timeline.worlds)) {
      if (world.npcs.some(npc => !npc.activity || (npc.activity.last?.day ?? 0) > timeline.day)) {
        ctx.addIssue({ code: 'custom', message: 'Invalid NPC activity or date' });
      }
    }
  }
}

const legacyActivity = bodyState.extend({ version: z.literal(3) }).superRefine(validateActivity);
function validateSocial(state: BodyState, ctx: z.RefinementCtx) {
  validateActivity(state, ctx);
  for (const timeline of Object.values(state.branches)) {
    const expected = socialHistory(timeline);
    for (const [realm, world] of Object.entries(timeline.worlds)) {
      if (JSON.stringify(world.social) !== JSON.stringify(expected[realm].social) ||
          world.household !== expected[realm].household) {
        ctx.addIssue({ code: 'custom', message: 'Social state does not match the timeline history' });
      }
    }
    for (const incident of timeline.events) {
      const roster = timeline.worlds[incident.world].npcs;
      const isResident = (id: string | undefined) => roster.some(npc => npc.id === id);
      const collective = ['shared_work', 'social_dispute', 'mentorship', 'household_formed'].includes(incident.type);
      if ((collective && (!isResident(incident.data.npc) || !isResident(incident.data.partner) ||
          incident.data.npc === incident.data.partner)) ||
          (['help', 'challenge'].includes(incident.type) && (!isResident(incident.data.npc) || incident.data.partner))) {
        ctx.addIssue({ code: 'custom', message: 'Invalid social event participants' });
      }
    }
  }
}

const legacySocial = bodyState.extend({ version: z.literal(4) }).superRefine(validateSocial);
function validateHousehold(state: BodyState, ctx: z.RefinementCtx) {
  validateSocial(state, ctx);
  for (const timeline of Object.values(state.branches)) {
    for (const [realm, world] of Object.entries(timeline.worlds)) {
      const events = timeline.events.filter(event => event.world === realm && event.type.startsWith('dependent_'));
      const dependent = traceDependent(events, realm);
      const roster = world.npcs.map(npc => npc.id);
      const adoption = events[0];
      const grown = events.filter(event => event.type === 'dependent_adult');
      if (JSON.stringify(world.dependent) !== JSON.stringify(dependent) ||
          (adoption && (adoption.type !== 'dependent_joined' || !world.household ||
            !adoption.parents.includes(world.household) || !roster.includes(adoption.data.npc ?? '') ||
            events.slice(1).some(event => event.type === 'dependent_joined' || !event.parents.includes(adoption.id) ||
              (event.type === 'dependent_guardian' && event.data.npc !== 'community' &&
                !roster.includes(event.data.npc ?? ''))) ||
            grown.length > 1 || grown.some(event => event.day < adoption.day + 14 * 365)))) {
        ctx.addIssue({ code: 'custom', message: 'Invalid dependent and guardianship history' });
      }
    }
  }
}

const legacyHousehold = bodyState.extend({ version: z.literal(5) }).superRefine(validateHousehold);
function validateResidents(state: BodyState, ctx: z.RefinementCtx) {
  validateHousehold(state, ctx);
  for (const body of state.bodies) {
    const last = body.independent?.last?.day;
    const departure = body.departure;
    if (Boolean(departure) !== Boolean(body.independent) ||
        (last !== undefined && (!departure || last <= departure.day ||
          last > (state.branches[departure.branch]?.day ?? -1) || (body.death && last >= body.death.day)))) {
      ctx.addIssue({ code: 'custom', message: 'Invalid former body activity' });
    }
  }
  for (const timeline of Object.values(state.branches)) {
    for (const [realm, world] of Object.entries(timeline.worlds)) {
      const child = world.dependent;
      const resident = world.resident;
      const expected = child?.adult ? promote(state.seed, realm, child, world.education ?? 0) : undefined;
      const milestones = child ? timeline.events.filter(event => event.world === realm &&
        event.data.npc === expected?.id && event.parents.includes(child.id)) : [];
      const deaths = milestones.filter(event => event.type === 'resident_death');
      const moves = milestones.filter(event => event.type === 'resident_separated');
      if (Boolean(resident) !== Boolean(expected) || (resident && expected && (
          resident.id !== expected.id || resident.physicalId !== expected.physicalId ||
          resident.birthDay !== expected.birthDay || resident.species !== expected.species ||
          resident.lifespan !== expected.lifespan || resident.occupation !== expected.occupation ||
          resident.education !== expected.education || (resident.activity.last?.day ?? 0) > timeline.day ||
          moves.length !== Number(resident.separated) || deaths.length !== Number(resident.died !== undefined) ||
          deaths[0]?.day !== resident.died ||
          (resident.died !== undefined && ((resident.activity.last?.day ?? 0) >= resident.died ||
            resident.died < resident.birthDay + resident.lifespan))))) {
        ctx.addIssue({ code: 'custom', message: 'Invalid independent resident lifecycle' });
      }
    }
  }
}

const legacyResidents = bodyState.extend({ version: z.literal(6) }).superRefine(validateResidents);
function validateDemography(state: BodyState, ctx: z.RefinementCtx) {
  validateResidents(state, ctx);
  for (const timeline of Object.values(state.branches)) {
    for (const [realm, world] of Object.entries(timeline.worlds)) {
      if (!world.population || !validPopulation(world.population, realm, timeline.day, state.seed, timeline.events)) {
        ctx.addIssue({ code: 'custom', message: 'Invalid population lineage' });
      }
    }
  }
}

const legacyPopulation = bodyState.extend({ version: z.literal(7) }).superRefine(validateDemography);
function validateResources(state: BodyState, ctx: z.RefinementCtx) {
  validateDemography(state, ctx);
  const lives = new Map(state.bodies.map(body => [body.number, body.world]));
  for (const timeline of Object.values(state.branches)) {
    for (const [realm, world] of Object.entries(timeline.worlds)) {
      try {
        if (JSON.stringify(world.inventory && { ...world.inventory, tools: world.inventory.tools ?? {} }) !== JSON.stringify(inventoryHistory(timeline.events, realm, lives))) {
          throw new Error('Inventory differs from ledger');
        }
      } catch {
        ctx.addIssue({ code: 'custom', message: 'Invalid inventory transaction history' });
      }
    }
  }
}

const legacyInventory = bodyState.extend({ version: z.literal(8) }).superRefine(validateResources);
function validateArcane(state: BodyState, ctx: z.RefinementCtx) {
  validateResources(state, ctx);
  for (const timeline of Object.values(state.branches)) {
    const arcane = timeline.worlds.arcane;
    const grain = arcane.granary;
    const pouches: Record<string, number> = {};
    let validShifts = true;
    for (const incident of timeline.events) {
      if (incident.type !== 'farm_shift') continue;
      const { life, amount } = incident.data;
      if (incident.world !== 'arcane' || !life || !amount || amount > 2 ||
          !state.bodies.some(body => body.number === life && body.world === 'arcane')) {
        validShifts = false;
        break;
      }
      pouches[life] = (pouches[life] ?? 0) + amount;
    }
    if (!grain || grain.stock - initialRations !== grain.harvested - grain.paid ||
        !validShifts || JSON.stringify(pouches) !== JSON.stringify(arcane.farmPouches) ||
        Object.entries(timeline.worlds).some(([id, world]) => world.position &&
          !realmWalkable(id, world.position.x, world.position.y))) {
      ctx.addIssue({ code: 'custom', message: 'Invalid Arcane granary accounting or walkable location' });
    }
  }
}

const legacyTools = bodyState.extend({ version: z.literal(10) }).superRefine(validateArcane);
function validateWoodland(state: BodyState, ctx: z.RefinementCtx) {
  validateArcane(state, ctx);
  for (const timeline of Object.values(state.branches)) {
    const woods = timeline.worlds.arcane.woodland;
    const history = timeline.events.filter(event => event.type.startsWith('woodland_'));
    const victory = history.filter(event => event.type === 'woodland_victory');
    const loot = history.filter(event => event.type === 'woodland_loot');
    const reports = history.filter(event => event.type === 'woodland_report');
    const gathered = history.filter(event => event.type === 'woodland_gather');
    const healed = history.filter(event => event.type === 'woodland_heal');
    const arcaneLives = state.bodies.filter(body => body.world === 'arcane').map(body => body.number);
    if ((!woods && history.length > 0) || (woods && (
      history.filter(event => event.type === 'woodland_discovered').length !== 1 ||
      history.some(event => event.world !== 'arcane' || !event.data.life || !arcaneLives.includes(event.data.life)) ||
      !woodlandWalkable(woods.position.x, woods.position.y) || !woodlandWalkable(woods.enemy.x, woods.enemy.y) ||
      Object.keys(woods.fighters).some(id => !arcaneLives.includes(Number(id))) ||
      (woods.visitor && !woods.fighters[woods.visitor]) ||
      woods.herbs !== 3 - gathered.length || reports.length > 1 ||
      (reports[0] && (!loot[0] || reports[0].data.life !== woods.loot || !reports[0].parents.includes(loot[0].id))) ||
      Object.entries(woods.fighters).some(([id, fighter]) => fighter.balm !==
        gathered.filter(event => event.data.life === Number(id)).length - healed.filter(event => event.data.life === Number(id)).length) ||
      victory.length !== Number(woods.enemy.health === 0) || loot.length !== Number(woods.loot !== undefined) ||
      (loot[0] && (!victory[0] || !loot[0].parents.includes(victory[0].id) || loot[0].data.life !== woods.loot))
    ))) ctx.addIssue({ code: 'custom', message: 'Invalid woodland or reward history' });
  }
}

const legacyWoodland = bodyState.extend({ version: z.literal(11) }).superRefine(validateWoodland);
const currentSchema = bodyState.extend({ version: z.literal(18) }).superRefine((state, ctx) => {
  validateWoodland(state, ctx);
  const lessons = new Set<string>();
  const emberLessons = new Set<string>();
  const mendingLessons = new Set<string>();
  for (const timeline of Object.values(state.branches)) {
    try{validateResidences(timeline.events,new Set(state.bodies.filter(b=>b.world==='arcane').map(b=>b.number)));}catch{ctx.addIssue({code:'custom',message:'Invalid residence history'});}
    try{
      const expected=marketHistory(timeline.events,new Map(state.bodies.map(body=>[body.number,body.world])));
      if(JSON.stringify(expected)!==JSON.stringify(timeline.worlds.arcane.market)||Object.entries(timeline.worlds).some(([id,w])=>id!=='arcane'&&w.market!==undefined))throw new Error('Market differs from ledger');
    }catch{ctx.addIssue({code:'custom',message:'Invalid market accounting'});}
    const a=timeline.worlds.arcane.archive,woods=timeline.worlds.arcane.woodland;
    const history=timeline.events.filter(e=>e.type==='archive_event');
    const by=(kind:string)=>history.filter(e=>e.data.archiveAction===kind);
    for(const document of by('document'))emberLessons.add(document.id);
    for(const ledger of by('treasure'))mendingLessons.add(ledger.id);
    for(const e of timeline.events.filter(e=>e.type==='guard_practice'||e.type==='spell_cast')){
      const origin=timeline.events.find(parent=>e.parents.includes(parent.id)&&parent.type==='woodland_discovered');
      const learned=e.data.spell==='ward'?state.soul.wardLesson:e.data.spell==='ember'?state.soul.emberLesson:state.soul.mendingLesson;
      if(e.world!=='arcane'||!origin||e.parents.length!==1||!e.data.life||!state.bodies.some(b=>b.number===e.data.life&&b.world==='arcane')||(e.type==='spell_cast'&&(!e.data.spell||!learned)))ctx.addIssue({code:'custom',message:'Invalid combat practice receipt'});
    }
    const legacies=timeline.events.filter(e=>e.type==='archive_legacy');
    const decision=a?.outcome?by(a.outcome)[0]:undefined;
    if(legacies.length>1||legacies.some(e=>e.world!=='arcane'||!decision||e.day<decision.day+30||e.data.life!==decision.data.life||e.parents.length!==1||e.parents[0]!==decision.id||e.data.archiveAction!==a?.outcome))
      ctx.addIssue({code:'custom',message:'Invalid delayed Archive consequence'});
    const has=(kind:string)=>by(kind).length===1;
    const precedes=(kind:string,parent:string)=>!has(kind)||(has(parent)&&by(kind)[0].parents.includes(by(parent)[0].id));
    const invalid=Object.entries(timeline.worlds).some(([id,w])=>id!=='arcane'&&w.archive!==undefined)||history.some(e=>e.world!=='arcane'||!e.data.archiveAction||!state.bodies.some(b=>b.number===e.data.life&&b.world==='arcane')||by(e.data.archiveAction).length!==1);
    if(invalid||(!a&&history.length>0)||(a&&(!woods||!validateArchive(a)||!has('discover')||
      (a.visitor!==undefined&&a.visitor!==woods.visitor)||
      !timeline.events.some(e=>e.type==='woodland_loot'&&by('discover')[0].parents.includes(e.id)&&e.data.life===by('discover')[0].data.life)||
      a.inscription!==has('inscription')||a.sealed!==has('seal')||a.document!==has('document')||a.rune!==has('rune')||a.secret!==has('secret')||
      Boolean(a.trapSprung)!==has('hazard')||!precedes('hazard','seal')||a.pacified!==has('pacify')||enemyIds.some(id=>(a.enemies[id].health===0)!==has(id))||
      (a.pacified&&has('archivist'))||Boolean(a.treasure)!==has('treasure')||(a.treasure&&by('treasure')[0].data.life!==a.treasure)||
      ['reveal','private','institution'].filter(has).length!==Number(Boolean(a.outcome))||(a.outcome&&(!has(a.outcome)||by(a.outcome)[0].data.life!==a.treasure))||
      !precedes('inscription','discover')||!precedes('seal','inscription')||!precedes('document','seal')||
      !precedes('rune','document')||!precedes('secret','document')||!precedes('pacify','rune')||
      !precedes('treasure',a.pacified?'pacify':'archivist')||Boolean(a.outcome&&!precedes(a.outcome,'treasure'))))){
      ctx.addIssue({code:'custom',message:'Invalid archive adventure history'});
    }
    for (const lesson of timeline.events.filter(event => event.type === 'ward_lesson')) {
      if (lesson.world !== 'arcane' || lesson.data.npc !== 'arcane:hero' ||
          !timeline.events.some(report => lesson.parents.includes(report.id) && report.type === 'woodland_report' &&
            report.data.life === lesson.data.life && lesson.day > report.day)) {
        ctx.addIssue({ code: 'custom', message: 'Invalid ward lesson history' });
      }
      lessons.add(lesson.id);
    }
    if(Object.entries(woods?.fighters??{}).some(([life,fighter])=>fighter.projectile&&(!fighter.projectile.receipt||woods?.visitor!==Number(life)||!timeline.events.some(e=>e.type==='arrow_shot'&&e.id===fighter.projectile?.receipt&&e.data.life===Number(life)))))ctx.addIssue({code:'custom',message:'Invalid active arrow receipt'});
    if (Object.values(timeline.worlds.arcane.woodland?.fighters ?? {}).some(fighter => !fighter.magic)) {
      ctx.addIssue({ code: 'custom', message: 'Missing body mana state' });
    }
  }
  if((mendingLessons.size>0)!==Boolean(state.soul.mendingLesson)||(state.soul.mendingLesson&&!mendingLessons.has(state.soul.mendingLesson)))ctx.addIssue({code:'custom',message:'Invalid Mending Light knowledge'});
  if((emberLessons.size>0)!==Boolean(state.soul.emberLesson)||(state.soul.emberLesson&&!emberLessons.has(state.soul.emberLesson)))ctx.addIssue({code:'custom',message:'Invalid Ember Bolt knowledge'});
  if (lessons.size !== Number(Boolean(state.soul.wardLesson)) ||
      (state.soul.wardLesson && !lessons.has(state.soul.wardLesson))) {
    ctx.addIssue({ code: 'custom', message: 'Invalid soul spell knowledge' });
  }
});

function migrateMagic(state: BodyState): GameState {
  for (const timeline of Object.values(state.branches)) {
    for (const fighter of Object.values(timeline.worlds.arcane.woodland?.fighters ?? {})) fighter.magic ??= freshMagic();
  }
  return currentSchema.parse({ ...state, version: 18 });
}

function migrateArcane(state: BodyState): GameState {
  for (const timeline of Object.values(state.branches)) {
    const arcane = timeline.worlds.arcane;
    for (const world of Object.values(timeline.worlds)) if (world.inventory) world.inventory.tools ??= {};
    arcane.granary ??= initialGranary();
    arcane.farmPouches ??= {};
    if (arcane.position && isWalkable(arcane.position.x, arcane.position.y) &&
        !realmWalkable('arcane', arcane.position.x, arcane.position.y)) arcane.position = { ...spawn };
  }
  return migrateMagic(state);
}

function migrateInventory(state: BodyState): GameState {
  for (const timeline of Object.values(state.branches)) {
    for (const world of Object.values(timeline.worlds)) world.inventory ??= initialInventory();
  }
  return migrateArcane(state);
}

function migratePopulation(state: BodyState): GameState {
  for (const timeline of Object.values(state.branches)) {
    for (const world of Object.values(timeline.worlds)) world.population ??= emptyPopulation();
  }
  return migrateInventory(state);
}

function migrateResidents(state: BodyState): GameState {
  for (const body of state.bodies) {
    if (body.departure) body.independent ??= initialActivity(state.seed, `former:${body.number}`);
  }
  for (const timeline of Object.values(state.branches)) {
    for (const [realm, world] of Object.entries(timeline.worlds)) {
      if (world.dependent?.adult) {
        world.resident ??= promote(state.seed, realm, world.dependent, world.education ?? 0);
      }
    }
  }
  return migratePopulation(state);
}

function socialHistory(timeline: z.infer<typeof branch>) {
  const records = Object.fromEntries(worlds.map(({ id }) => [id, { social: initialSocial(id),
    household: undefined as string | undefined }]));
  for (const event of timeline.events) {
    const record = records[event.world];
    const { npc, partner } = event.data;
    if (!npc || !Object.hasOwn(record.social.resident, npc) ||
        (partner && (!Object.hasOwn(record.social.resident, partner) || npc === partner))) continue;
    remember(record.social, event);
    if (event.type === 'household_formed') record.household = event.id;
  }
  return records;
}

function migrateSocial(state: BodyState): GameState {
  for (const timeline of Object.values(state.branches)) {
    const records = socialHistory(timeline);
    for (const [realm, world] of Object.entries(timeline.worlds)) {
      world.social = records[realm].social;
      if (records[realm].household) world.household = records[realm].household;
    }
  }
  return migrateResidents(state);
}

function migrateActivity(state: BodyState): GameState {
  for (const timeline of Object.values(state.branches)) {
    for (const world of Object.values(timeline.worlds)) {
      for (const npc of world.npcs) npc.activity = initialActivity(state.seed, npc.id);
    }
  }
  return migrateSocial(state);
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
  if (typeof value === 'object' && value !== null && 'version' in value && value.version === 3) {
    return migrateSocial(legacyActivity.parse(value));
  }
  if (typeof value === 'object' && value !== null && 'version' in value && value.version === 4) {
    const previous = legacySocial.parse(value);
    return migrateResidents(previous);
  }
  if (typeof value === 'object' && value !== null && 'version' in value && value.version === 5) {
    return migrateResidents(legacyHousehold.parse(value));
  }
  if (typeof value === 'object' && value !== null && 'version' in value && value.version === 6) {
    return migratePopulation(legacyResidents.parse(value));
  }
  if (typeof value === 'object' && value !== null && 'version' in value && value.version === 7) {
    return migrateInventory(legacyPopulation.parse(value));
  }
  if (typeof value === 'object' && value !== null && 'version' in value && value.version === 8) {
    return migrateArcane(legacyInventory.parse(value));
  }
  if (typeof value === 'object' && value !== null && 'version' in value && value.version === 9) {
    return migrateArcane(legacyInventory.parse({ ...value, version: 8 }));
  }
  if (typeof value === 'object' && value !== null && 'version' in value && value.version === 10) {
    return migrateMagic(legacyTools.parse(value));
  }
  if (typeof value === 'object' && value !== null && 'version' in value && value.version === 11) {
    return migrateMagic(legacyWoodland.parse(value));
  }
  if(typeof value==='object'&&value!==null&&'version' in value&&(value.version===12||value.version===13||value.version===14||value.version===15)){
    const old=bodyState.parse(value);
    const first=Object.values(old.branches).flatMap(b=>b.events).filter(e=>e.type==='archive_event'&&e.data.archiveAction==='treasure').sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1)))[0];
    if(first)old.soul.mendingLesson=first.id;
    return gameSchema.parse({...old,version:18});
  }
  if(typeof value==='object'&&value!==null&&'version' in value&&(value.version===16||value.version===17))return gameSchema.parse({...value,version:18});
  return gameSchema.parse(value);
}


export type GameState = z.infer<typeof gameSchema>;
export type Timeline = GameState['branches'][string];
export type GameEvent = Timeline['events'][number];

export type Life = z.infer<typeof life>;
