import { isWalkable, spawn } from '../../content/worlds/terrain.ts';
import { worlds } from '../../content/worlds/index.ts';
import type { GameState, Timeline, GameEvent } from './schema.ts';

export type Command =
  | { type: 'move'; direction: keyof typeof directions }
  | { type: 'fork' | 'reincarnate' }
  | { type: 'switch'; id: string }
  | { type: 'travel'; world: string }
  | { type: 'train' | 'advance'; days: number }
  | { type: 'intervene'; id: string; action: 'help' | 'challenge' };

const directions = {
  north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0],
} as const;
const clone = structuredClone;
function fail(message: string): never { throw new Error(message); }
export function create(seed = 1, world = "arcane"): GameState {
 if (!Number.isSafeInteger(seed)) fail("Invalid seed");
 if(!worlds.some(w=>w.id===world)) fail("Unknown world");
 const s: GameState = {version:1,seed,seq:0,soul:{id:"player",xp:0,memories:[],life:1},active:"root",world,branches:{}};
 s.branches.root={id:"root",parent:null,forkDay:0,day:0,events:[],worlds:Object.fromEntries(worlds.map(w=>[w.id,{stage:0,npcs:[{id:w.id+":hero",name:w.hero,age:20,skill:10,alive:true,trust:0,goal:"protect "+w.faction,biography:"Raised near the seat of "+w.faction},{id:w.id+":rival",name:w.rival,age:23,skill:12,alive:true,trust:0,goal:"gain influence",biography:"Lost a livelihood during regional unrest"}] as [Timeline["worlds"][string]["npcs"][number], Timeline["worlds"][string]["npcs"][number]]}]))};
 return s;
}
function event(s: GameState, b: Timeline, world: string, type: GameEvent["type"], data: GameEvent["data"] = {}, parents: string[] = []) {
 const e={id:"e"+(++s.seq),day:b.day,world,type,data,parents};b.events.push(e);return e.id;
}
export function command(input: GameState, c: Command): GameState {
 const s=clone(input), b=s.branches[s.active], w=b.worlds[s.world];
 switch(c.type){
 case "move": {
   if (!Object.hasOwn(directions, c.direction)) fail("Unknown direction");
   const [dx, dy] = directions[c.direction];
   const position = w.position ?? spawn;
   const x = position.x + dx;
   const y = position.y + dy;
   if (!isWalkable(x, y)) return input;
   w.position = { x, y };
   break;
 }
 case "fork": {const id="t"+(++s.seq);s.branches[id]={...clone(b),id,parent:b.id,forkDay:b.day};s.active=id;break;}
 case "switch": if(!Object.hasOwn(s.branches,c.id))fail("Unknown timeline");s.active=c.id;break;
 case "travel": if(!Object.hasOwn(b.worlds,c.world))fail("Unknown world");if(s.soul.xp<30)fail("Requires 30 soul XP");s.soul.memories.push({branch:b.id,world:s.world,day:b.day});s.soul.life++;s.world=c.world;event(s,b,s.world,"arrival");break;
 case "train": if(!Number.isInteger(c.days)||c.days<1||c.days>365)fail("Invalid duration");s.soul.xp+=c.days;advance(s,c.days);break;
 case "advance": if(!Number.isInteger(c.days)||c.days<1||c.days>3650)fail("Invalid duration");advance(s,c.days);break;
 case "intervene": {const n=w.npcs.find(n=>n.id===c.id);if(!n?.alive)fail("Unavailable character");if(!["help","challenge"].includes(c.action))fail("Unknown action");n.trust+=c.action==="help"?30:-30;const id=event(s,b,s.world,c.action,{npc:n.id});n.lastCause=id;break;}
 case "reincarnate": s.soul.memories.push({branch:b.id,world:s.world,day:b.day});s.soul.life++;event(s,b,s.world,"reincarnation");break;
 default: fail("Unknown command");
 }return s;
}
function advance(state: GameState, days: number) {
  const schedules = Object.values(state.branches)
    .sort((left, right) => left.id < right.id ? -1 : left.id === right.id ? 0 : 1)
    .map(timeline => ({
      timeline,
      start: timeline.day,
      nextTraining: 30 - timeline.day % 30,
      nextBirthday: 365 - timeline.day % 365,
    }));

  // Dispatch by elapsed time across all timelines so batching cannot reorder event IDs.
  for (;;) {
    const offset = schedules.reduce(
      (next, schedule) => Math.min(next, schedule.nextTraining, schedule.nextBirthday), Infinity,
    );
    if (offset > days) break;
    for (const schedule of schedules) {
      const training = schedule.nextTraining === offset;
      const birthday = schedule.nextBirthday === offset;
      if (!training && !birthday) continue;
      if (training) schedule.nextTraining += 30;
      if (birthday) schedule.nextBirthday += 365;
      schedule.timeline.day = schedule.start + offset;
      updateWorlds(state, schedule.timeline, training, birthday);
    }
  }
  for (const { timeline, start } of schedules) timeline.day = start + days;
}

function updateWorlds(state: GameState, timeline: Timeline, training: boolean, birthday: boolean) {
  for (const definition of worlds) {
    const world = timeline.worlds[definition.id];
    for (const npc of world.npcs) {
      if (!npc.alive) continue;
      if (training) npc.skill += trainingGain(state.seed, npc.id, timeline.day);
      if (birthday && ++npc.age >= 85) {
        npc.alive = false;
        event(state, timeline, definition.id, 'death', { npc: npc.id });
      }
    }
    if (timeline.day % 90 !== 0 || world.stage >= 3) continue;
    const [hero, rival] = world.npcs;
    const allied = hero.alive && hero.trust >= 30;
    world.stage++;
    const outcomes = [
      'rising_tension',
      allied ? 'negotiated_alliance' : 'faction_split',
      allied ? 'crisis_averted' : 'crisis',
    ] as const;
    world.lastEvent = event(state, timeline, definition.id, outcomes[world.stage - 1], {
      story: definition.title,
      crisis: definition.crisis,
      actor: hero.alive ? hero.id : rival.alive ? rival.id : null,
    }, [world.lastEvent, hero.lastCause].filter(cause => cause !== undefined));
  }
}

// A draw is keyed to a character and day, so linked histories share draws
// and scheduling or iteration order cannot change anyone's training results.
function trainingGain(seed: number, characterId: string, day: number): number {
  let hash = 2166136261;
  for (const character of `${seed}:${characterId}:${day}`) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }
  return 1 + ((hash >>> 0) % 3 === 0 ? 1 : 0);
}
