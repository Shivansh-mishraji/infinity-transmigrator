import {talents,type Background} from '../souls/profile.ts';
import type {GameEvent} from './schema.ts';
import type {Gear} from '../combat/equipment.ts';
export const skills={
 farming:{name:'Farming',effect:'Mastery shortens a field shift from three days to two.'},
 woodworking:{name:'Woodworking',effect:'After six gathers, extract up to two timber lengths when resources and pack space permit.'},
 mining:{name:'Mining',effect:'After six gathers, extract up to two stone pieces when resources and pack space permit.'},
 crafting:{name:'Crafting',effect:'Mastery reduces multi-day crafting jobs by one day.'},
 swordsmanship:{name:'Swordsmanship',effect:'Each three successful sword hits grants one bonus damage (maximum two).'},
 spear:{name:'Spear mastery',effect:'Each three successful spear hits grants one bonus damage (maximum two).'},
 archery:{name:'Archery',effect:'Each mastery threshold grants one bonus arrow damage (maximum two).'},
 defense:{name:'Defensive combat',effect:'After three successful blocks, guarding costs one stamina instead of two.'},
 magic:{name:'Magical control',effect:'After three successful casts, each spell costs one less mana.'},
 spell:{name:'Spell mastery',effect:'Every three casts of the same spell shorten its cooldown by one step (maximum two).'},
 trading:{name:'Trading',effect:'After six completed trades, sales earn one additional crown without minting currency.'},
} as const;
export type Skill=keyof typeof skills;
export type Spell='ward'|'ember'|'mending';
export function practice(events:readonly GameEvent[],life:number,skill:Skill):number{
 const relevant=events.filter(e=>e.world==='arcane'&&e.data.life===life);
 if(skill==='spell')return Math.max(0,...(['ward','ember','mending'] as const).map(spell=>relevant.filter(e=>e.type==='spell_cast'&&e.data.spell===spell).length));
 if(skill==='swordsmanship'||skill==='spear'){
  const kind=skill==='swordsmanship'?'sword':'spear';
  const weapons=new Set(relevant.filter(e=>e.type==='tool_transaction'&&e.data.toolAction==='make'&&e.data.toolKind===kind).map(e=>e.id));
  return relevant.filter(e=>e.type==='equipment_wear'&&e.data.tool&&weapons.has(e.data.tool)).length;
 }
 return relevant.reduce((sum,e)=>sum+Number(
 skill==='farming'?e.type==='farm_shift':
 skill==='woodworking'?e.type==='resource_transaction'&&e.data.operation==='gather'&&e.data.item==='timber':
 skill==='mining'?e.type==='resource_transaction'&&e.data.operation==='gather'&&e.data.item==='stone':
 skill==='crafting'?(e.type==='tool_transaction'&&e.data.toolAction==='make'||e.type==='resource_transaction'&&e.data.operation==='craft'||e.type==='arrow_craft'):
 skill==='archery'?e.type==='arrow_shot':
 skill==='defense'?e.type==='guard_practice':
 skill==='magic'?e.type==='spell_cast':
 e.type==='market_event'&&e.data.marketAction!=='wage'),0);
}
export const threshold=(skill:Skill,background?:Background)=>background&&talents[background].skill===skill?2:['woodworking','mining','trading'].includes(skill)?6:3;
export const mastery=(events:readonly GameEvent[],life:number,skill:Skill,background?:Background)=>Math.min(2,Math.floor(practice(events,life,skill)/threshold(skill,background)));
export const craftDays=(days:number,events:readonly GameEvent[],life:number,background?:Background)=>Math.max(1,days-Number(mastery(events,life,'crafting',background)>0));
export const guardCost=(events:readonly GameEvent[],life:number)=>mastery(events,life,'defense')?1:2;
export const manaDiscount=(events:readonly GameEvent[],life:number)=>mastery(events,life,'magic')?1:0;
export const cooldownDiscount=(events:readonly GameEvent[],life:number,spell:Spell)=>Math.min(2,Math.floor(events.filter(e=>e.world==='arcane'&&e.type==='spell_cast'&&e.data.life===life&&e.data.spell===spell).length/3));
export function skilledGear(g:Gear,kind:string|undefined,events:readonly GameEvent[],life:number):Gear{
 const bonus=kind==='sword'?mastery(events,life,'swordsmanship'):kind==='spear'?mastery(events,life,'spear'):0;
 return bonus?{...g,weapon:{...g.weapon,damage:g.weapon.damage+bonus}}:g;
}
