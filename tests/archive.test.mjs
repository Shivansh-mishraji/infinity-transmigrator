import {test} from 'node:test';
import assert from 'node:assert/strict';
import {create,command} from '../packages/simulation/index.ts';
import {exportSave,importSave,importLegacy} from '../packages/persistence/index.ts';
import {initialArchive,archiveWalkable,stepArchive,castEmber,beginArchiveAttack} from '../packages/combat/archive.ts';
import {basicGear,equipment} from '../packages/combat/equipment.ts';
import {initialFighter} from '../packages/combat/woodland.ts';
import {castMending} from '../packages/combat/magic.ts';
const act=(s,action)=>command(s,{type:'archive',action});
const woods=(s,action)=>command(s,{type:'woodland',action});
const w=s=>s.branches[s.active].worlds.arcane;
const a=s=>w(s).archive;
function move(s,direction,n=1){for(let i=0;i<n;i++)s=command(s,{type:'move',direction});return s;}
function enter(){
 let s=command(create(),{type:'train',days:30});
 s=move(move(move(s,'north'),'east',6),'south');
 s=woods(s,'enter');s=move(s,'east',3);
 for(let i=0;i<4;i++)s=woods(s,'tick');
 for(let i=0;i<70&&w(s).woodland.enemy.health;i++){
  const area=w(s).woodland,p=area.fighters['1'];
  if(area.enemy.windup===1&&!p.swing)s=woods(s,'guard');else s=woods(s,'attack');
  s=woods(s,'tick');
 }
 assert.equal(w(s).woodland.enemy.health,0);
 s=woods(s,'loot');s=move(s,'east',9);return act(s,'enter');
}
function open(s){
 s=move(s,'north',2);s=act(s,'read');s=move(move(s,'south',2),'east',3);s=act(s,'unseal');
 s=move(move(s,'east',2),'north',3);s=act(s,'study');s=move(move(s,'east',2),'south');s=act(s,'attune');return s;
}
function resolve(s){
 s=move(move(s,'north'),'east',5);s=act(s,'pacify');s=move(move(s,'east'),'south',4);return act(s,'claim');
}
function returnVillage(s){
 s=move(move(move(move(s,'north',4),'west',8),'south',3),'west',5);
 s=act(s,'leave');s=move(s,'west',12);s=woods(s,'leave');return move(move(s,'north'),'west',6);
}
test('archive seal, mechanisms, unique ledger, alternate decisions and migration',async()=>{
 let s=enter();assert.equal(archiveWalkable(a(s),5,5),false);assert.throws(()=>act(s,'unseal'),/Read the inscription/);
 s=open(s);assert.ok(s.soul.emberLesson);assert.equal(archiveWalkable(a(s),10,2),true);
 const saved=await importSave(await exportSave(s));assert.deepEqual(saved,s);
 const forged=structuredClone(s);a(forged).secret=true;assert.throws(()=>importLegacy(JSON.stringify(forged)),/archive adventure history/);
 s=resolve(s);assert.ok(s.soul.mendingLesson);assert.ok(a(s).pacified);assert.equal(a(s).treasure,1);assert.throws(()=>act(s,'claim'),/Resolve/);
 s=returnVillage(s);const original=s;const fork=command(s,{type:'fork'});const revealed=act(fork,'reveal');
 assert.equal(a(revealed).outcome,'reveal');assert.equal(w(revealed).npcs[0].trust,w(original).npcs[0].trust+25);
 const root=command(revealed,{type:'switch',id:'root'});const privateChoice=act(root,'private');
 assert.equal(a(privateChoice).outcome,'private');assert.equal(privateChoice.soul.xp,root.soul.xp+20);
 assert.equal(privateChoice.branches[fork.active].worlds.arcane.archive.outcome,'reveal');
 const later=command(privateChoice,{type:'advance',days:60});
 assert.equal(later.branches.root.events.filter(e=>e.type==='archive_legacy').length,1);
 assert.match(later.branches.root.events.find(e=>e.type==='archive_legacy').data.summary,/undisclosed/);
 assert.match(later.branches[fork.active].events.find(e=>e.type==='archive_legacy').data.summary,/lesson/);
 const publicChoice=act(original,'institution');assert.equal(w(publicChoice).npcs[1].trust,w(original).npcs[1].trust+25);
 const publicLater=command(publicChoice,{type:'advance',days:60});assert.match(publicLater.branches.root.events.find(e=>e.type==='archive_legacy').data.summary,/public witness collection/);
 assert.deepEqual(await importSave(await exportSave(privateChoice)),privateChoice);
 const legacy=structuredClone(privateChoice);legacy.version=15;delete legacy.soul.mendingLesson;assert.deepEqual(importLegacy(JSON.stringify(legacy)),privateChoice);
 const old=create();old.version=13;assert.deepEqual(importLegacy(JSON.stringify(old)),create());
});
test('archive sentinel and wisp have distinct range and Ember Bolt spends mana and can miss',()=>{
 const d=initialArchive(),p=initialFighter();d.sealed=true;d.position={x:7,y:7};
 assert.equal(castEmber(d,p,false,10),false);assert.equal(castEmber(d,p,true,0),false);
 assert.equal(castEmber(d,p,true,10),true);assert.equal(p.magic.mana,5);assert.equal(castEmber(d,p,true,10),false);
 stepArchive(d,p,10,basicGear);const hit=stepArchive(d,p,10,basicGear);assert.equal(d.enemies.sentinel.health,3);assert.deepEqual(hit.defeated,[]);
 const q=initialFighter();d.position={x:9,y:7};d.enemies.wisp.x=9;d.enemies.wisp.y=8;
 assert.equal(castEmber(d,q,true,10),true);stepArchive(d,q,10,basicGear);assert.ok(stepArchive(d,q,10,basicGear).defeated.includes('wisp'));
 const miss=initialArchive(),caster=initialFighter();miss.sealed=true;miss.position={x:7,y:7};
 assert.equal(castEmber(miss,caster,true,10),true);miss.position={x:6,y:7};
 stepArchive(miss,caster,10,basicGear);stepArchive(miss,caster,10,basicGear);
 assert.equal(miss.enemies.sentinel.health,9);assert.equal(caster.magic.mana,5);
});
test('Hollow Archivist has a faster close-range second phase and can be defeated by melee',()=>{
 const d=initialArchive(),p=initialFighter();d.sealed=true;d.document=true;d.rune=true;d.position={x:13,y:2};
 const gear={...basicGear,weapon:equipment.sword.weapon};
 assert.equal(beginArchiveAttack(d,p,gear),true);stepArchive(d,p,40,gear);assert.equal(d.enemies.archivist.health,10);
 for(let i=0;i<30&&d.enemies.archivist.health;i++){
  if(!p.cooldown&&!p.swing)beginArchiveAttack(d,p,gear);
  stepArchive(d,p,40,gear);
 }
 assert.equal(d.enemies.archivist.health,0);assert.ok(p.health>0);
});

test('unstable rune is a one-time environmental hazard and is disabled by the witness mechanism',async()=>{
 let s=enter();s=move(s,'north',2);s=act(s,'read');s=move(move(s,'south',2),'east',3);s=act(s,'unseal');
 const health=w(s).woodland.fighters[1].health;
 s=move(s,'east',4);assert.equal(a(s).trapSprung,true);assert.equal(w(s).woodland.fighters[1].health,health-3);
 s=move(move(s,'west'),'east');assert.equal(w(s).woodland.fighters[1].health,health-3);
 assert.deepEqual(await importSave(await exportSave(s)),s);
});

test('Mending Light requires the learned technique, consumes body mana and heals after two steps',()=>{
 const d=initialArchive(),p=initialFighter();p.health=9;
 assert.equal(castMending(p.magic,p.health,false,10),false);
 assert.equal(castMending(p.magic,p.health,true,0),false);
 assert.equal(castMending(p.magic,p.health,true,10),true);
 assert.equal(p.magic.mana,5);assert.equal(castMending(p.magic,p.health,true,10),false);
 stepArchive(d,p,10,basicGear);assert.equal(p.health,9);
 stepArchive(d,p,10,basicGear);assert.equal(p.health,14);
});
