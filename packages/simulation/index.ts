import {residence} from './residence.ts';
import {profileSchema,talents,type Profile} from '../souls/profile.ts';
import {mastery,craftDays,guardCost,manaDiscount,cooldownDiscount,skilledGear,type Spell} from './skills.ts';
import {aimSchema,launch,type Aim} from '../combat/projectile.ts';
import {attackCost} from '../combat/equipment.ts';
import {initialMarket,payCoins,exchange} from '../resources/market.ts';
import {archiveGate,archiveEntrance,sealDoor,inscription,library,rune,secret,discovery,trapTile,archiveStory,initialArchive,archiveWalkable,enemyAt,near,same,stepArchive,beginArchiveAttack,beginArchiveGuard,castEmber,type ArchiveAction} from '../combat/archive.ts';
import { equipment,type Kind } from '../combat/equipment.ts';
import { castWard,castMending } from '../combat/magic.ts';
import { balmPatch, distance, initialFighter, initialWoodland, startGuard, startSwing, stepWoodland, villageGate, woodlandGate, woodlandWalkable } from '../combat/woodland.ts';
import { harvest, initialGranary, payRations, wagesFrom, type Wage } from '../resources/granary.ts';
import { combatEquipment, definitionOf, equipmentKind, holdEstate, inheritEquipment,wearEquipment,makeArrows,spendArrow, facility, handleTool, initialInventory, itemId,tradePack, toolOperation, provisionChange, transact, transferProvisions, workSite, type Item, type Operation, type ToolOperation } from '../resources/inventory.ts';
import { emptyPopulation, tickPopulation } from '../families/population.ts';
import { promote, workResident } from '../families/resident.ts';
import { names } from '../families/household.ts';
import { initialSocial, remember } from '../ai/social.ts';
import { initialActivity, tickActivity } from '../ai/activity.ts';
import { occupations } from '../../content/worlds/occupations.ts';
import { farm, meeting, realmWalkable, spawn } from '../../content/worlds/terrain.ts';
import { arcs } from '../../content/worlds/stories.ts';
import { worlds } from '../../content/worlds/index.ts';
import { adulthood, currentLife, embodiedAdult, makeLife, vesselEligibility } from '../souls/index.ts';
import type { GameState, Timeline, GameEvent } from './schema.ts';

export type ArchiveCommand='enter'|'leave'|'read'|'unseal'|'study'|'attune'|'find'|'attack'|'guard'|'ward'|'ember'|'mending'|'heal'|'tick'|'pacify'|'claim'|'reveal'|'private'|'institution';
export type Command =
 | {type:'residence'} | {type:'arrows'} | {type:'shoot';aim:Aim}
  | {type:'will';npc?:'arcane:hero'|'arcane:rival'}
  | {type:'trade';action:'buy'|'sell';item:Item}
  | {type:'archive';action:ArchiveCommand}
  | { type: 'woodland'; action: 'enter' | 'leave' | 'attack' | 'guard' | 'tick' | 'loot' | 'rest' | 'forage' | 'heal' | 'report' | 'learn' | 'ward' | 'mending' }
  | { type: 'tool'; operation: ToolOperation; id?: string; kind?:Kind }
  | { type: 'farm' }
  | { type: 'resource'; operation: Operation; item: Item }
  | { type: 'move'; direction: keyof typeof directions }
  | { type: 'fork' }
  | { type: 'switch'; id: string }
  | { type: 'travel'; world: string }
  | { type: 'reincarnate'; world?: string }
  | { type: 'train' | 'advance'; days: number }
  | { type: 'intervene'; id: string; action: 'help' | 'challenge' };

const directions = {
  north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0],
} as const;
const clone = structuredClone;
function fail(message: string): never { throw new Error(message); }
export function create(seed = 1, world = "arcane", name?:string,profile?:Profile): GameState {
 if(name!==undefined&&(!name.trim()||name.trim().length>40))fail("Choose a name between 1 and 40 characters");
 if (!Number.isSafeInteger(seed)) fail("Invalid seed");
 if(!worlds.some(w=>w.id===world)) fail("Unknown world");
 const initial=makeLife(seed,1,'root',world,0,'initial');
 if(profile){initial.profile=profileSchema.parse(profile);initial.strength=Math.max(1,initial.strength+talents[initial.profile.background].strength);}
 const s: GameState = {version:17,bodies:[initial],seed,seq:0,soul:{id:"player",...(name!==undefined?{name:name.trim()}:{}),xp:0,memories:[],life:1},active:"root",world,branches:{}};
 s.branches.root={id:"root",parent:null,forkDay:0,day:0,events:[],worlds:Object.fromEntries(worlds.map(w=>[w.id,{stage:0,inventory:initialInventory(), ...(w.id === 'arcane' ? { granary: initialGranary(), farmPouches: {} } : {}),population:emptyPopulation(),social:initialSocial(w.id),npcs:[{id:w.id+":hero",name:w.hero,age:20,skill:10,alive:true,trust:0,goal:"protect "+w.faction,biography:occupations[w.id][2],activity:initialActivity(seed,w.id+":hero")},{id:w.id+":rival",name:w.rival,age:23,skill:12,alive:true,trust:0,goal:"gain influence",biography:occupations[w.id][3],activity:initialActivity(seed,w.id+":rival")}] as [Timeline["worlds"][string]["npcs"][number], Timeline["worlds"][string]["npcs"][number]]}]))};
 return s;
}
function event(s: GameState, b: Timeline, world: string, type: GameEvent["type"], data: GameEvent["data"] = {}, parents: string[] = []) {
 const e={id:"e"+(++s.seq),day:b.day,world,type,data,parents};b.events.push(e);
 const social = b.worlds[world].social;
 if (social) remember(social, e);
 return e.id;
}
function settleEquipment(s:GameState,b:Timeline,world:string,life:number,death:string){
 const area=b.worlds[world],inventory=area.inventory;
 if(!inventory||!holdEstate(inventory,life))return;
 const estate=event(s,b,world,'equipment_estate',{life,summary:'Equipment placed into estate custody.'},[death]);
 const beneficiary=b.events.findLast(e=>e.type==='equipment_will'&&e.world===world&&e.data.life===life)?.data.npc;
 if((beneficiary!=='arcane:hero'&&beneficiary!=='arcane:rival')||!area.npcs.some(n=>n.id===beneficiary&&n.alive))return;
 for(const [id,item] of Object.entries(inventory.tools??{})){
  if(item.life!==life||item.custody!=='estate')continue;
  inheritEquipment(inventory,life,id,beneficiary);
  event(s,b,world,'equipment_inheritance',{life,npc:beneficiary,tool:id,summary:`${definitionOf(item).name} passed to ${area.npcs.find(n=>n.id===beneficiary)!.name} by the recorded will.`},[estate,id]);
 }
}
export function command(input: GameState, c: Command): GameState {
 const s=clone(input), b=s.branches[s.active], w=b.worlds[s.world];
 const body = currentLife(s);
 if ((c.type==='residence'||c.type === 'arrows'||c.type==='shoot'||c.type === 'will' || c.type === 'trade' || c.type === 'archive' || c.type === 'woodland' || c.type === 'tool' || c.type === 'farm' || c.type === 'resource' || c.type === 'move' || c.type === 'train' || c.type === 'intervene') && !embodiedAdult(s)) {
   fail(body.death ? 'Your soul needs a new body' : 'Wait until this body reaches adulthood');
 }
 const practiceReceipt=(spell?:Spell)=>{
  const origin=b.events.find(e=>e.type==='woodland_discovered');if(!origin)fail('Missing adventure history');
  event(s,b,s.world,spell?'spell_cast':'guard_practice',{life:body.number,...(spell?{spell}:{}),summary:spell?'Practiced '+spell:'Blocked a threatening strike.'},[origin.id]);
 };
 const discount=()=>manaDiscount(b.events,body.number);
 const cooling=(spell:Spell)=>cooldownDiscount(b.events,body.number,spell);
 const inWoods = !body.death&&w.woodland?.visitor === body.number;
 const inArchive=!body.death&&w.archive?.visitor===body.number;
 if(inArchive&&!['archive','shoot','move','fork','switch'].includes(c.type))fail('Return to the woodland first');
 if (inWoods && !['archive','woodland','shoot', 'move', 'fork', 'switch'].includes(c.type)) fail('Return to Vesper Hollow first');
 switch(c.type){
 case "residence":{
  if(s.world!=='arcane'||distance(w.position??spawn,facility)!==0)fail('Visit the cooperative warehouse to arrange lodging');
  const home=residence(b.events,body.number);
  if(home.claim||!home.qualified)fail('Complete a field shift before applying for a cooperative room');
  const shift=b.events.findLast(e=>e.type==='farm_shift'&&e.world==='arcane'&&e.data.life===body.number)!;
  event(s,b,'arcane','residence_claim',{life:body.number,x:facility.x,y:facility.y,summary:'The cooperative granted this body a personal room with access to its existing warehouse locker.'},[shift.id]);break;
 }
 case "arrows":{
  if(s.world!=='arcane'||!w.inventory||distance(w.position??spawn,facility)!==0)fail('Craft arrows at the warehouse bench');
  if(body.lifespan-body.ageDays<=1)fail('The body cannot finish the work');
  makeArrows(w.inventory,body.number);advance(s,1);
  event(s,b,s.world,'arrow_craft',{life:body.number,x:facility.x,y:facility.y,summary:'Made four arrows from timber and stone.'});break;
 }
 case "shoot":{
  if(!inWoods||!w.inventory||!aimSchema.safeParse(c.aim).success)fail('Aim the bow in an adventure area');
  const p=w.woodland!.fighters[body.number],gear=combatEquipment(w.inventory,body.number);
  if(!gear.main||gear.main[1].kind!=='bow'||!w.inventory.arrows?.[body.number])fail('Equip a usable bow and craft arrows');
  if(p.projectile||p.swing||p.guard||p.cooldown||p.stamina<attackCost(gear.gear)||w.archive?.cast)fail('Recover before shooting');
  const bonus=mastery(b.events,body.number,'archery',body.profile?.background);
  spendArrow(w.inventory,body.number,gear.main[0]);p.stamina-=attackCost(gear.gear);p.cooldown=4;
  const shot=event(s,b,s.world,'arrow_shot',{life:body.number,tool:gear.main[0],summary:'Released a hunting arrow.'},[gear.main[0]]);
  p.projectile={...launch(inArchive?w.archive!.position:w.woodland!.position,c.aim,bonus),receipt:shot};break;
 }
 case "will":{
  if(s.world!=='arcane'||distance(w.position??spawn,facility)!==0)fail('Record the will at the village warehouse');
  if(c.npc!==undefined&&((c.npc!=='arcane:hero'&&c.npc!=='arcane:rival')||!w.npcs.some(n=>n.id===c.npc&&n.alive)))fail('Choose an available beneficiary');
  event(s,b,s.world,'equipment_will',{life:body.number,...(c.npc?{npc:c.npc}:{}),x:facility.x,y:facility.y,summary:c.npc?'Recorded an equipment beneficiary.':'Revoked the equipment will.'});break;
 }
 case "trade":{
  if(s.world!=='arcane'||!w.inventory||distance(w.position??spawn,facility)!==0)fail('Visit the Vesper cooperative at the warehouse');
  if(!itemId.safeParse(c.item).success||!['buy','sell'].includes(c.action))fail('Invalid market trade');
  const market=w.market??=initialMarket();
  const bonus=c.action==='sell'&&mastery(b.events,body.number,'trading')>0;
  const amount=exchange(market,body.number,c.action,c.item,bonus);
  tradePack(w.inventory,body.number,c.action,c.item);
  event(s,b,s.world,'market_event',{life:body.number,marketAction:c.action,item:c.item,amount,...(bonus?{skillBonus:true}:{}),x:facility.x,y:facility.y,summary:`${c.action==='buy'?'Bought':'Sold'} one ${c.item} for ${amount} crowns.`});
  break;
 }
 case "archive":{
  if(s.world!=='arcane')fail('The Archive is in Alderwake Wood');
  const woods=w.woodland,player=woods?.fighters[body.number];
  const previous=(kind:ArchiveAction)=>b.events.findLast(e=>e.type==='archive_event'&&e.data.archiveAction===kind);
  const record=(kind:ArchiveAction,summary:string,parents:string[]=[])=>event(s,b,s.world,'archive_event',{life:body.number,archiveAction:kind,summary},parents);
  const cause=(kind:ArchiveAction)=>{const e=previous(kind);if(!e)fail('Missing archive history');return e.id;};
  if(c.action==='enter'){
   if(inArchive||!inWoods||!woods||!player||!same(woods.position,archiveGate))fail('Reach the ruined eastern arch in Alderwake');
   if(!w.archive){
    const seal=b.events.findLast(e=>e.type==='woodland_loot'&&e.data.life===body.number);
    if(!seal||woods.loot!==body.number)fail('Recover the brass archive seal first');
    w.archive=initialArchive();record('discover','Beyond the ruined arch, a buried witness hall lies silent.',[seal.id]);
   }
   if(!w.archive.sealed&&woods.loot!==body.number)fail('The unopened archive needs the recovered seal');
   w.archive.visitor=body.number;w.archive.position={...archiveEntrance};delete w.archive.cast;
   player.swing=0;player.guard=0;delete player.projectile;break;
  }
  const a=w.archive;
  if(!a)fail('Discover the Archive first');
  if(c.action==='reveal'||c.action==='private'||c.action==='institution'){
   if(inWoods||!near(w.position??spawn,meeting)||a.treasure!==body.number||a.outcome)fail('Return with the Witness Ledger to the village pool');
   if(c.action==='reveal'&&!w.npcs[0].alive)fail('Kael is no longer available');
   if(c.action==='institution'&&!w.npcs[1].alive)fail('The steward is no longer available');
   a.outcome=c.action;
   const summaries={reveal:'Kael received the Witness Ledger and pledged to teach its warning.',private:'The Witness Ledger was kept private; its lessons strengthened the soul.',institution:'The village steward accepted the Ledger into public custody.'};
   const id=record(c.action,summaries[c.action],[cause('treasure')]);
   if(c.action==='private')s.soul.xp+=20;
   else {const npc=w.npcs[c.action==='reveal'?0:1];npc.trust+=25;npc.lastCause=id;npc.goal=c.action==='reveal'?'Teach the warning of the Forgotten Throne':'Preserve the public Witness Ledger';}
   break;
  }
  if(!inArchive||!woods||!player)fail('Enter the Forgotten Archive');
  const pos=a.position;
  if(c.action==='leave'){
   if(!same(pos,archiveEntrance))fail('Return to the entrance to retreat');
   delete a.visitor;delete a.cast;player.swing=0;player.guard=0;delete player.projectile;break;
  }
  if(c.action==='read'){
   if(a.inscription||!near(pos,inscription))fail('Approach the entrance inscription');
   a.inscription=true;record('inscription',archiveStory.inscription,[cause('discover')]);break;
  }
  if(c.action==='unseal'){
   if(a.sealed||!a.inscription||!near(pos,sealDoor)||woods.loot!==body.number)fail('Read the inscription and bring the seal to the witness door');
   a.sealed=true;record('seal','The brass seal turned; the witness hall opened.',[cause('inscription')]);break;
  }
  if(c.action==='study'){
   if(!a.sealed||a.document||!near(pos,library))fail('Approach the catalogue in the library');
   a.document=true;const id=record('document',archiveStory.document,[cause('seal')]);s.soul.emberLesson??=id;break;
  }
  if(c.action==='attune'){
   if(a.rune||!a.document||!near(pos,rune))fail('Study the catalogue and approach the witness rune');
   a.rune=true;record('rune',archiveStory.rune,[cause('document')]);break;
  }
  if(c.action==='find'){
   if(a.secret||!a.document||!near(pos,secret))fail('The catalogue reveals a catch in the lower stacks');
   a.secret=true;record('secret','The hidden lower passage opened to the vault.',[cause('document')]);break;
  }
  if(c.action==='pacify'){
   if(a.pacified||!a.enemies.archivist.health||!a.rune||!a.inscription||!near(pos,a.enemies.archivist))fail('Read the witness oath and approach Ilyra');
   a.pacified=true;a.enemies.archivist.windup=0;a.enemies.archivist.cooldown=0;
   record('pacify','Ilyra recognized the witness oath and stood aside.',[cause('rune'),cause('inscription')]);break;
  }
  if(c.action==='claim'){
   if(a.treasure||!near(pos,discovery)||(!a.pacified&&a.enemies.archivist.health>0))fail('Resolve the guardian and approach the records vault');
   a.treasure=body.number;const id=record('treasure',archiveStory.treasure,[cause(a.pacified?'pacify':'archivist')]);s.soul.mendingLesson??=id;break;
  }
  const loadout=combatEquipment(w.inventory,body.number);
  if(c.action==='attack'){if(!beginArchiveAttack(a,player,loadout.gear))return input;break;}
  if(c.action==='guard'){if(!beginArchiveGuard(player,guardCost(b.events,body.number)))return input;break;}
  if(c.action==='ward'){if(!s.soul.wardLesson||!player.magic||!castWard(player.magic,discount(),cooling('ward')))return input;practiceReceipt('ward');break;}
  if(c.action==='ember'){if(!castEmber(a,player,Boolean(s.soul.emberLesson),body.strength,discount(),cooling('ember')))return input;practiceReceipt('ember');break;}
  if(c.action==='mending'){if(!player.magic||!castMending(player.magic,player.health,Boolean(s.soul.mendingLesson),body.strength,discount(),cooling('mending')))return input;practiceReceipt('mending');break;}
  if(c.action==='heal'){
   if(!player.balm||player.health===20)fail('Healing needs a balm leaf and an injury');
   player.balm--;player.health=Math.min(20,player.health+5);
   event(s,b,s.world,'woodland_heal',{life:body.number,summary:'Used woodland balm to treat an archive injury.'});break;
  }
  if(c.action!=='tick')fail('Unknown archive command');
  const before=JSON.stringify([a,player]);
  const result=stepArchive(a,player,body.strength,skilledGear(loadout.gear,loadout.main?.[1].kind,b.events,body.number));
  if(result.guardedHit)practiceReceipt();
  for(const entry of [result.weaponHit?loadout.main:undefined,result.shieldHit?loadout.off:undefined,result.armorHit?loadout.body:undefined]){
   if(!entry||!w.inventory)continue;wearEquipment(w.inventory,body.number,entry[0]);event(s,b,s.world,'equipment_wear',{life:body.number,tool:entry[0]},[entry[0]]);
  }
  for(const id of result.defeated)record(id,id==='archivist'?'The Hollow Archivist fell; the witness vault can be approached.':id==='wisp'?'The Ink Wisp dispersed.':'The Brass Indexer stopped.',[cause('discover')]);
  if(result.died){
   delete a.visitor;delete a.cast;delete woods.visitor;delete player.projectile;
   body.deathCause='combat';body.death={branch:b.id,day:b.day,event:event(s,b,s.world,'body_death',{life:body.number,summary:'Fell within the Forgotten Archive.'})};
   settleEquipment(s,b,s.world,body.number,body.death.event);s.soul.memories.push({branch:b.id,world:s.world,day:b.day});
  }else if(before===JSON.stringify([a,player]))return input;
  break;
 }
 case "woodland": {
   if (s.world !== 'arcane') fail('The woodland lies beyond Vesper Hollow');
   const position = w.position ?? spawn;
   if (c.action === 'enter') {
     if (inWoods || distance(position, villageGate) !== 0) fail('Enter at the east gate');
     if (!w.woodland) {
       w.woodland = initialWoodland();
       event(s, b, s.world, 'woodland_discovered', {
         life: body.number, summary: 'The east trail leads to Alderwake Wood.',
       });
     }
     w.woodland.visitor = body.number;
     w.woodland.position = { ...woodlandGate };
     const fighter = w.woodland.fighters[body.number] ??= initialFighter();
     fighter.swing = 0;
     fighter.guard = 0;
     delete fighter.projectile;
     break;
   }
   const woods = w.woodland;
   const player = woods?.fighters[body.number];
   if (c.action === 'rest') {
     if (inWoods || distance(position, facility) !== 0 || !player || (player.health === 20 && (player.magic?.mana ?? 8) === 8)) fail('Rest at the warehouse after an injury');
     const days=residence(b.events,body.number).occupied?1:3;
     if (body.lifespan - body.ageDays <= days) fail('The body cannot finish resting');
     advance(s, days);
     delete player.projectile;Object.assign(player, initialFighter(), { balm: player.balm });
     break;
   }
   if (c.action === 'report') {
     const host = w.npcs[0];
     const loot = b.events.findLast(incident => incident.type === 'woodland_loot');
     if (inWoods || distance(position, meeting) > 1 || !host.alive || woods?.loot !== body.number ||
         !loot || b.events.some(incident => incident.type === 'woodland_report')) fail('Bring the archive seal to Kael');
     host.trust += 30;
     host.lastCause = event(s, b, s.world, 'woodland_report', {
       life: body.number, npc: host.id, summary: 'Kael recognized the drowned archive seal and agreed to share the evidence.',
     }, [loot.id]);
     break;
   }
   if (c.action === 'learn') {
     const kael = w.npcs[0];
     const report = b.events.findLast(incident => incident.type === 'woodland_report' && incident.data.life === body.number);
     if (inWoods || distance(position, meeting) > 1 || !kael.alive || kael.trust < 30 || !report ||
         s.soul.wardLesson || body.lifespan - body.ageDays <= 2 ||
         ((85 - kael.age) * 365 - b.day % 365 <= 2)) fail('Kael cannot teach the ward yet');
     advance(s, 2);
     s.soul.wardLesson = event(s, b, s.world, 'ward_lesson', {
       life: body.number, npc: kael.id, summary: 'Kael taught the Vesper Ward after studying the recovered seal.',
     }, [report.id]);
     kael.lastCause = s.soul.wardLesson;
     break;
   }
   if (!woods || !inWoods || !player) fail('Enter Alderwake Wood first');
   if (c.action === 'leave') {
     if (distance(woods.position, woodlandGate) !== 0) fail('Return to the west trail to leave');
     delete woods.visitor;
     player.swing = 0;
     player.guard = 0;
     delete player.projectile;
     break;
   }
   if(c.action==='mending'){if(!player.magic||!castMending(player.magic,player.health,Boolean(s.soul.mendingLesson),body.strength,discount(),cooling('mending')))return input;practiceReceipt('mending');break;}
   if (c.action === 'ward') {
     if (!s.soul.wardLesson || !player.magic || !castWard(player.magic,discount(),cooling('ward'))) return input;
     practiceReceipt('ward');break;
   }
   if (c.action === 'attack') {
     if (woods.enemy.health === 0 || !startSwing(player,combatEquipment(w.inventory,body.number).gear)) return input;
     break;
   }
   if (c.action === 'guard') {
     if (woods.enemy.health === 0 || !startGuard(player,guardCost(b.events,body.number))) return input;
     break;
   }
   if (c.action === 'loot') {
     if (woods.enemy.health > 0 || woods.loot || distance(woods.position, woods.enemy) > 1) fail('Approach the defeated husk to recover its evidence');
     const victory = b.events.findLast(incident => incident.type === 'woodland_victory');
     if (!victory) fail('Missing encounter history');
     woods.loot = body.number;
     event(s, b, s.world, 'woodland_loot', { life: body.number, summary: 'Recovered a brass archive seal from the husk.' }, [victory.id]);
     break;
   }
   if (c.action === 'forage') {
     if (distance(woods.position, balmPatch) !== 0 || woods.herbs === 0) fail('No balm available at this spot');
     woods.herbs--;
     player.balm++;
     event(s, b, s.world, 'woodland_gather', { life: body.number, summary: 'Gathered one woodland balm leaf.' });
     break;
   }
   if (c.action === 'heal') {
     if (!player.balm || player.health === 20) fail('Healing needs a balm leaf and an injury');
     player.balm--;
     player.health = Math.min(20, player.health + 5);
     event(s, b, s.world, 'woodland_heal', { life: body.number, summary: 'Used woodland balm to treat an injury.' });
     break;
   }
   if (c.action !== 'tick') fail('Unknown woodland action');
   if (!player.projectile && !player.swing && !player.guard && !player.cooldown && player.stamina === 10 && !player.magic?.recovery &&
       (woods.enemy.health === 0 || (distance(woods.position, woods.enemy) > 5 && !woods.enemy.windup))) return input;
   const loadout=combatEquipment(w.inventory,body.number);
   const result=stepWoodland(woods,player,body.strength,skilledGear(loadout.gear,loadout.main?.[1].kind,b.events,body.number));
   if(result.guardedHit)practiceReceipt();
   for(const entry of [result.weaponHit?loadout.main:undefined,result.shieldHit?loadout.off:undefined,result.armorHit?loadout.body:undefined]){
     if(!entry||!w.inventory)continue;wearEquipment(w.inventory,body.number,entry[0]);event(s,b,s.world,'equipment_wear',{life:body.number,tool:entry[0]},[entry[0]]);
   }
   if (result.defeated) event(s, b, s.world, 'woodland_victory', {
     life: body.number, summary: 'The Bramble husk fell. Its archive seal can be recovered.',
   }, b.events.filter(incident => incident.type === 'woodland_discovered').slice(-1).map(incident => incident.id));
   if (result.died) {
     delete woods.visitor;delete player.projectile;
     body.deathCause = 'combat';
     body.death = {
       branch: b.id, day: b.day,
       event: event(s, b, s.world, 'body_death', { life: body.number, summary: 'Fell to the Bramble husk.' }),
     };
     settleEquipment(s,b,s.world,body.number,body.death.event);
     s.soul.memories.push({ branch: b.id, world: s.world, day: b.day });
   }
   break;
 }
 case "tool": {
   if (s.world !== 'arcane' || !w.inventory || !toolOperation.safeParse(c.operation).success) fail('Unknown tool action');
   const position = w.position ?? spawn;
   if (c.operation !== 'equip' && (position.x !== facility.x || position.y !== facility.y)) fail('Go to the warehouse bench');
   const kind=c.kind??'drawknife';
   if(!equipmentKind.safeParse(kind).success||(c.operation!=='make'&&c.kind))fail('Invalid equipment kind');
   if(c.operation==='equip'){const t=w.inventory.tools?.[c.id??''];if(t&&body.strength<definitionOf(t).strength)fail('Train physical strength before equipping this item');}
   const duration=c.operation==='make'?craftDays(equipment[kind].days,b.events,body.number,body.profile?.background):c.operation==='repair'?1:0;
   if (duration >= body.lifespan - body.ageDays) fail('The body cannot complete the work');
   if (duration) advance(s, duration);
   const id = event(s, b, s.world, 'tool_transaction', {
     life: body.number, toolAction: c.operation, ...(c.id ? { tool: c.id } : {}), x: position.x, y: position.y,...(c.operation==='make'&&kind!=='drawknife'?{toolKind:kind}:{}),
   }, c.id && c.operation !== 'make' ? [c.id] : []);
   handleTool(w.inventory, c.operation, body.number, c.operation === 'make' ? id : c.id ?? '',kind);
   break;
 }
 case "resource": {
   if (!['gather', 'deposit', 'withdraw', 'craft'].includes(c.operation) ||
       !itemId.safeParse(c.item).success || !w.inventory) fail('Unknown resource action');
   const position = w.position ?? spawn;
   const spot = workSite(c.operation, c.item);
   if (position.x !== spot.x || position.y !== spot.y) fail('Move to the resource or warehouse first');
   const duration = c.operation === 'craft' ? craftDays(3,b.events,body.number,body.profile?.background) : c.operation === 'gather' ? 1 : 0;
   if (duration >= body.lifespan - body.ageDays) fail('The body cannot finish this activity');
   const bonus=s.world==='arcane'&&c.operation==='gather'&&c.item!=='brace'&&mastery(b.events,body.number,c.item==='timber'?'woodworking':'mining')>0;
   transact(w.inventory, c.operation, c.item, body.number,bonus);
   if (duration) advance(s, duration);
   event(s, b, s.world, 'resource_transaction', { operation: c.operation, item: c.item, life: body.number, ...(bonus?{skillBonus:true}:{}),x: spot.x, y: spot.y });
   break;
 }
 case "farm": {
   const position = w.position ?? spawn;
   if (s.world !== 'arcane' || !w.granary || position.x !== farm.x || position.y !== farm.y) {
     fail('Go to the Vesper fields first');
   }
   const pouches = w.farmPouches!;
   if ((pouches[body.number] ?? 0) >= 12 || w.granary.stock === 0) fail('No wage available or ration pouch full');
   const duration=mastery(b.events,body.number,'farming',body.profile?.background)?2:3;
   if (body.lifespan - body.ageDays <= duration) fail('The body cannot finish this shift');
   const account = { provisions: pouches[body.number] ?? 0 };
   const paid = payRations(w.granary, account, 2);
   pouches[body.number] = account.provisions;
   advance(s, duration);
   const shift=event(s, b, s.world, 'farm_shift', { life: body.number, amount: paid, summary: 'Worked a shift in the Vesper fields.' });
   const coins=payCoins(w.market??=initialMarket(),body.number,paid);
   if(coins)event(s,b,s.world,'market_event',{life:body.number,marketAction:'wage',amount:coins,summary:`The cooperative paid ${coins} crowns for the shift.`},[shift]);
   break;
 }
 case "move": {
   if (!Object.hasOwn(directions, c.direction)) fail("Unknown direction");
   const [dx, dy] = directions[c.direction];
   const position = inArchive?w.archive!.position:inWoods ? w.woodland!.position : w.position ?? spawn;
   const x = position.x + dx;
   const y = position.y + dy;
   if(inArchive){
     const a=w.archive!;if(!archiveWalkable(a,x,y)||enemyAt(a,x,y))return input;a.position={x,y};
     if(!a.rune&&!a.trapSprung&&same(a.position,trapTile)){
       const p=w.woodland!.fighters[body.number],warded=Boolean(p.magic?.remaining);
       a.trapSprung=true;p.health=Math.max(0,p.health-(warded?0:3));
       const parent=b.events.findLast(e=>e.type==='archive_event'&&e.data.archiveAction==='seal')!;
       event(s,b,s.world,'archive_event',{life:body.number,archiveAction:'hazard',summary:warded?'Vesper Ward absorbed a floor rune discharge.':'An unstable floor rune discharged and caused an injury.'},[parent.id]);
       if(!p.health){delete a.visitor;delete a.cast;delete w.woodland!.visitor;body.deathCause='combat';
         body.death={branch:b.id,day:b.day,event:event(s,b,s.world,'body_death',{life:body.number,summary:'Fell within the Forgotten Archive.'})};
         settleEquipment(s,b,s.world,body.number,body.death.event);s.soul.memories.push({branch:b.id,world:s.world,day:b.day});}
     }
     break;
   }
   if (inWoods) {
     const woods = w.woodland!;
     if (!woodlandWalkable(x, y) || (woods.enemy.health > 0 && distance({ x, y }, woods.enemy) === 0)) return input;
     woods.position = { x, y };
     break;
   }
   if (!realmWalkable(s.world, x, y)) return input;
   w.position = { x, y };
   break;
 }
 case "fork": {const id="t"+(++s.seq);s.branches[id]={...clone(b),id,parent:b.id,forkDay:b.day};s.active=id;break;}
 case "switch": if(!Object.hasOwn(s.branches,c.id))fail("Unknown timeline");s.active=c.id;break;
 case "travel": {
   const reason = vesselEligibility(s, c.world);
   if (reason) fail(reason);
   if (!body.death && body.ageDays < adulthood) fail('Wait until this body reaches adulthood');
   if (!body.death) {
     body.departure = { branch: b.id, day: b.day,
       event: event(s, b, body.world, 'body_departure', { life: body.number }) };
     body.independent = initialActivity(s.seed, `former:${body.number}`);
     s.soul.memories.push({ branch: b.id, world: body.world, day: b.day });
   }
   enterLife(s, b, c.world, 'transmigration');
   break;
 }
 case "train": {
   if (!Number.isInteger(c.days) || c.days < 1 || c.days > 365) fail('Invalid duration');
   const practiced = Math.min(c.days, body.lifespan - body.ageDays);
   body.strength += practiced;
   s.soul.xp += practiced;
   advance(s, c.days);
   break;
 }
 case "advance": if(!Number.isInteger(c.days)||c.days<1||c.days>3650)fail("Invalid duration");advance(s,c.days);break;
 case "intervene": {const n=w.npcs.find(n=>n.id===c.id);if(!n?.alive)fail("Unavailable character");if(!["help","challenge"].includes(c.action))fail("Unknown action");n.trust+=c.action==="help"?30:-30;const id=event(s,b,s.world,c.action,{npc:n.id},n.lastCause ? [n.lastCause] : []);n.lastCause=id;break;}
 case "reincarnate": {
   if (!body.death) fail('Reincarnation is available after death');
   const realm = c.world ?? s.world;
   if (!Object.hasOwn(b.worlds, realm)) fail('Unknown world');
   enterLife(s, b, realm, 'reincarnation');
   break;
 }
 default: fail("Unknown command");
 }return s;
}
function enterLife(state: GameState, timeline: Timeline, world: string, entry: 'reincarnation' | 'transmigration') {
  state.world = world;
  state.soul.life++;
  state.bodies.push(makeLife(state.seed, state.soul.life, timeline.id, world, timeline.day, entry));
  delete timeline.worlds[world].position;
  event(state, timeline, world, entry === 'reincarnation' ? 'reincarnation' : 'arrival', {
    life: state.soul.life,
  });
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

  const occupied = currentLife(state);
  const mortalBodies = state.bodies.filter(body => !body.death).map(body => ({
    body,
    branch: body === occupied ? state.active : body.departure!.branch,
    expires: body.lifespan - body.ageDays,
  })).sort((left, right) => left.expires - right.expires || left.body.number - right.body.number);
  const formerByBranch = new Map<string, typeof mortalBodies>();
  for (const cached of mortalBodies) {
    if (!cached.body.independent) continue;
    const list = formerByBranch.get(cached.branch) ?? [];
    list.push(cached);
    formerByBranch.set(cached.branch, list);
  }
  let deathIndex = 0;
  const starts = new Map(schedules.map(schedule => [schedule.timeline.id, schedule.start]));

  // Dispatch by elapsed time across all timelines so batching cannot reorder event IDs.
  for (;;) {
    const dueDeath = mortalBodies[deathIndex]?.expires ?? Infinity;
    const offset = schedules.reduce(
      (next, schedule) => Math.min(next, schedule.nextTraining, schedule.nextBirthday), dueDeath,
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
      if (training) {
        for (const { body, expires } of formerByBranch.get(schedule.timeline.id) ?? []) {
          if (offset >= expires) continue;
          const actor = { id: `former:${body.number}`, activity: body.independent!, skill: body.strength };
          const grain = schedule.timeline.worlds[body.world].granary;
          tickActivity(actor, schedule.timeline.day, state.seed, 'ordinary', grain ? wagesFrom(grain) : undefined);
          body.strength = actor.skill;
        }
      }
    }
    while (mortalBodies[deathIndex]?.expires === offset) {
      const { body, branch } = mortalBodies[deathIndex++];
      const timeline = state.branches[branch];
      timeline.day = starts.get(branch)! + offset;
      body.death = { branch, day: timeline.day,
        event: event(state, timeline, body.world, 'body_death', { life: body.number }) };
      settleEquipment(state,timeline,body.world,body.number,body.death.event);
      if (body === occupied) state.soul.memories.push({ branch, world: body.world, day: timeline.day });
    }
  }
  for (const { body, expires } of mortalBodies) body.ageDays += Math.min(days, expires);
  for (const { timeline, start } of schedules) timeline.day = start + days;
}

function updateWorlds(state: GameState, timeline: Timeline, training: boolean, birthday: boolean) {
  for (const definition of worlds) {
    const world = timeline.worlds[definition.id];
    const prior = world.lastEvent && timeline.events.findLast(item => item.id === world.lastEvent);
    const conditions = prior && prior.type === 'crisis' ? 'crisis' :
      prior && (prior.type === 'crisis_averted' || prior.type === 'negotiated_alliance') ? 'accord' : 'ordinary';
    const funding = world.granary ? wagesFrom(world.granary) : undefined;
    if (training && world.granary) {
      const staffed = world.npcs.some(npc => npc.alive) || world.population?.active.length;
      if (staffed) harvest(world.granary, conditions === 'crisis' ? 3 : 15);
    }
    for (const npc of world.npcs) {
      if (!npc.alive) continue;
      if (training && npc.activity) {
        const actor = { id: npc.id, skill: npc.skill, activity: npc.activity };
        tickActivity(actor, timeline.day, state.seed, conditions, funding);
        npc.skill = actor.skill;
      }
      if (birthday && ++npc.age >= 85) {
        npc.alive = false;
        npc.lastCause = event(state, timeline, definition.id, 'death', { npc: npc.id });
      }
    }
    if(definition.id==='arcane'&&training&&world.archive?.outcome&&!timeline.events.some(e=>e.type==='archive_legacy')){
      const choice=world.archive.outcome;
      const decision=timeline.events.findLast(e=>e.type==='archive_event'&&e.data.archiveAction===choice);
      if(decision&&timeline.day>=decision.day+30){
        const recipient=world.npcs[choice==='institution'?1:0];
        const active=choice!=='private'&&recipient.alive;
        if(active){recipient.skill+=3;recipient.goal=choice==='reveal'?'Teach the witness history':'Organize public witness records';}
        const summary=choice==='private'?'The private Ledger remains undisclosed; the village learned nothing new.':active?(choice==='reveal'?'Kael prepared a witness-history lesson.':'The steward organized a public witness collection.'):'The intended keeper died before the knowledge could be shared.';
        const id=event(state,timeline,'arcane','archive_legacy',{life:decision.data.life,archiveAction:choice,summary},[decision.id]);
        if(active)recipient.lastCause=id;
      }
    }
    if (world.household && (training || birthday)) updateHousehold(state, timeline, definition.id, training, conditions, funding);
    if (training && timeline.day % 60 === 0) meetResidents(state, timeline, definition.id, conditions, funding);
    if (birthday && timeline.day >= 730 && world.population) {
      tickPopulation(world.population, definition.id, timeline.day, state.seed, conditions,
        (type, data, parents) => event(state, timeline, definition.id, type, data, parents), funding);
    }
    const arc = arcs[definition.id];
    if (world.stage >= arc.days.length || timeline.day < arc.days[world.stage]) continue;
    const [hero, rival] = world.npcs;
    const previous = prior;
    const united = hero.alive && hero.trust >= arc.trust;
    const stableAccord = united && previous && previous.type === 'negotiated_alliance';
    const outcome: { type: GameEvent['type']; summary: string } = world.stage === 0 ? { type: 'rising_tension', summary: hero.alive ? arc.warning :
      `Warnings of ${definition.crisis} spread after ${hero.name}’s death.` } :
      world.stage === 1 ? united ? { type: 'negotiated_alliance', summary: arc.accord } :
        { type: 'faction_split', summary: rival.alive ? arc.rupture :
          `The ${definition.faction} fails to agree on a response to the ${definition.crisis}.` } :
        stableAccord ? { type: 'crisis_averted', summary: arc.resolution } :
          { type: 'crisis', summary: arc.fallout };
    if (world.stage === 2 && stableAccord) hero.goal = 'maintain the settlement accord';
    if (world.stage === 2 && !stableAccord && rival.alive) rival.goal = 'coordinate local recovery';
    world.stage++;
    world.lastEvent = event(state, timeline, definition.id, outcome.type, {
      story: definition.title,
      crisis: definition.crisis,
      actor: hero.alive ? hero.id : rival.alive ? rival.id : null,
      summary: outcome.summary,
    }, [world.lastEvent, hero.lastCause].filter(cause => cause !== undefined));
  }
}

function meetResidents(state: GameState, timeline: Timeline, realm: string,
  conditions: 'ordinary' | 'accord' | 'crisis', funding?: Wage) {
  const world = timeline.worlds[realm];
  const [first, second] = world.npcs;
  const social = world.social;
  if (!first.alive || !second.alive || !first.activity || !second.activity || !social) return;

  const firstView = social.resident[first.id];
  const secondView = social.resident[second.id];
  const firstTie = firstView.ties[second.id];
  const secondTie = secondView.ties[first.id];
  const outlook = firstView.ties.player.trust + secondView.ties.player.trust;
  const parents = [...new Set([
    firstView.memories.findLast(item => item.about === second.id)?.id,
    first.lastCause ?? second.lastCause,
  ].filter(id => id !== undefined))];
  const participants = { npc: first.id, partner: second.id };
  if (!world.household && conditions === 'accord' && firstTie.friendship >= 30 &&
      secondTie.friendship >= 30 && first.activity.provisions + second.activity.provisions >= 6) {
    world.household = event(state, timeline, realm, 'household_formed', {
      ...participants, summary: `${first.name} and ${second.name} establish a shared household.`,
    }, parents);
    return;
  }

  const quarrel = (conditions === 'crisis' ? 15 : 0) - outlook * 2 +
    first.activity.thrift * 2 + firstTie.hostility - firstTie.trust;
  if (quarrel >= 28) {
    if (first.activity.provisions + second.activity.provisions === 0) return;
    event(state, timeline, realm, 'social_dispute', {
      ...participants, summary: `${first.name} and ${second.name} dispute how to share provisions.`,
    }, parents);
    return;
  }

  const [mentor, learner] = first.skill >= second.skill ? [first, second] : [second, first];
  if (firstTie.trust >= 16 && secondTie.trust >= 16 && mentor.skill - learner.skill >= 3 &&
      mentor.activity!.fatigue <= 85 && learner.activity!.fatigue <= 85 &&
      learner.activity!.provisions > 0) {
    provisionChange(learner.activity!, -1);
    learner.activity!.fatigue += 10;
    mentor.activity!.fatigue += 10;
    learner.skill += 3;
    event(state, timeline, realm, 'mentorship', {
      npc: mentor.id, partner: learner.id,
      summary: `${mentor.name} shares training techniques with ${learner.name}.`,
    }, parents);
    return;
  }

  if (first.activity.fatigue > 90 || second.activity.fatigue > 90) return;
  for (const resident of [first.activity, second.activity]) {
    resident.fatigue += 10;
    if (funding) funding.pay(resident, world.household ? 2 : 1);
    else provisionChange(resident, Math.min(12 - resident.provisions, world.household ? 2 : 1));
  }
  event(state, timeline, realm, 'shared_work', {
    ...participants, summary: `${first.name} and ${second.name} earn provisions on a shared shift.`,
  }, parents);
}

function updateHousehold(state: GameState, timeline: Timeline, realm: string, workingMonth: boolean, conditions: Parameters<typeof workResident>[3], funding?: Wage) {
  const world = timeline.worlds[realm];
  const household = world.household!;
  const name = names[realm];
  const living = world.npcs.filter(npc => npc.alive && npc.activity);
  const dependent = world.dependent;
  if (!dependent) {
    const formation = timeline.events.findLast(incident => incident.id === household);
    if (!workingMonth || living.length !== 2 ||
        living.some(npc => npc.activity!.provisions < 3) ||
        !formation || timeline.day < formation.day + 180) return;
    for (const npc of living) provisionChange(npc.activity!, -2);
    const guardian = living[0].id;
    const id = event(state, timeline, realm, 'dependent_joined', {
      npc: guardian, summary: `${name} joins the household at age two.`,
    }, [household]);
    world.dependent = { id, guardian, admitted: timeline.day, adult: false };
    return;
  }
  if (!dependent.adult && timeline.day >= dependent.admitted + 14 * 365) {
    dependent.adult = true;
    world.resident = promote(state.seed, realm, dependent, world.education ?? 0);
    event(state, timeline, realm, 'dependent_adult', {
      summary: `${name} reaches adulthood and chooses an occupation.`,
    }, [dependent.id]);
  }
  if (!dependent.adult && dependent.guardian !== 'community' &&
      !living.some(npc => npc.id === dependent.guardian)) {
    const cause = world.npcs.find(npc => npc.id === dependent.guardian)?.lastCause;
    dependent.guardian = living[0]?.id ?? 'community';
    event(state, timeline, realm, 'dependent_guardian', {
      npc: dependent.guardian,
      summary: living.length ? `${living[0].name} becomes guardian to ${name}.` :
        `The settlement assumes guardianship of ${name}.`,
    }, cause ? [dependent.id, cause] : [dependent.id]);
  }
  const guardian = living.find(npc => npc.id === dependent.guardian) ?? living[0];
  if (!dependent.adult) {
    if (workingMonth && guardian?.activity && guardian.activity.provisions > 0) {
      provisionChange(guardian.activity, -1);
      if (guardian.activity.last?.action === 'train' ||
          (conditions === 'accord' && guardian.activity.last?.action === 'work')) world.education = (world.education ?? 0) + 1;
    }
    return;
  }

  const resident = world.resident!;
  if (resident.died !== undefined) return;
  if (timeline.day >= resident.birthDay + resident.lifespan) {
    resident.died = timeline.day;
    event(state, timeline, realm, 'resident_death', {
      npc: resident.id, summary: `${name} dies at the end of their physical life.`,
    }, [dependent.id]);
    return;
  }
  if (!workingMonth) return;
  workResident(resident, timeline.day, state.seed, conditions, funding);
  if (!resident.separated && (living.length === 0 ||
      (resident.activity.discipline + resident.activity.thrift >= 5 && resident.activity.provisions >= 7))) {
    resident.separated = true;
    event(state, timeline, realm, 'resident_separated', {
      npc: resident.id, summary: `${name} establishes a separate residence in the settlement.`,
    }, [dependent.id]);
  }
  if (!resident.separated && guardian?.activity && resident.activity.last?.action === 'work' &&
      resident.activity.provisions >= 4 && guardian.activity.provisions < 12) {
    transferProvisions(resident.activity, guardian.activity, 1);
  }
}
