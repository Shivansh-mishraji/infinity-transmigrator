import {talents,type Background} from '../souls/profile.ts';
import type {GameEvent} from './schema.ts';
export const skills={
 farming:{name:'Farming',effect:'After three shifts, work takes two days instead of three.'},
 crafting:{name:'Crafting',effect:'After three completed craft jobs, jobs taking at least two days finish one day sooner.'},
 archery:{name:'Archery',effect:'Every three arrows fired increases arrow damage by one, up to two bonus damage.'},
} as const;
export type Skill=keyof typeof skills;
export function practice(events:readonly GameEvent[],life:number,skill:Skill):number{
 return events.reduce((sum,e)=>sum+Number(e.world==='arcane'&&e.data.life===life&&(
 skill==='farming'?e.type==='farm_shift':
 skill==='crafting'?(e.type==='tool_transaction'&&e.data.toolAction==='make'||e.type==='resource_transaction'&&e.data.operation==='craft'||e.type==='arrow_craft'):
 e.type==='arrow_shot')),0);
}
export const mastery=(events:readonly GameEvent[],life:number,skill:Skill,background?:Background)=>Math.min(2,Math.floor(practice(events,life,skill)/(background&&talents[background].skill===skill?2:3)));
export const craftDays=(days:number,events:readonly GameEvent[],life:number,background?:Background)=>Math.max(1,days-Number(mastery(events,life,'crafting',background)>0));
