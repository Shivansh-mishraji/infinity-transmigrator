import {test} from 'node:test';
import assert from 'node:assert/strict';
import {create,command} from '../packages/simulation/index.ts';
import {exportSave,importSave,importLegacy} from '../packages/persistence/index.ts';
import {fly,launch} from '../packages/combat/projectile.ts';
import {initialFighter,initialWoodland,stepWoodland} from '../packages/combat/woodland.ts';
import {initialArchive,stepArchive} from '../packages/combat/archive.ts';
import {basicGear} from '../packages/combat/equipment.ts';
const w=s=>s.branches[s.active].worlds.arcane;
const move=(s,direction,n=1)=>{for(let i=0;i<n;i++)s=command(s,{type:'move',direction});return s;};
const woods=(s,action)=>command(s,{type:'woodland',action});
function bow(){
 let s=move(create(),'west');
 for(let i=0;i<4;i++)s=command(s,{type:'resource',operation:'gather',item:'timber'});
 s=move(s,'east');s=command(s,{type:'resource',operation:'craft',item:'brace'});
 s=command(s,{type:'tool',operation:'make',kind:'bow'});
 const id=Object.keys(w(s).inventory.tools)[0];s=command(s,{type:'tool',operation:'equip',id});
 s=move(s,'east',2);s=command(s,{type:'resource',operation:'gather',item:'stone'});s=move(s,'west',2);
 s=command(s,{type:'arrows'});return {s,id};
}
test('arrow flight respects windup, walls, finite range, woodland and archive collision',()=>{
 const p=launch({x:2,y:5},'east',0);
 assert.equal(fly(p,()=>true,()=>false),true);assert.equal(p.x,2);
 fly(p,()=>true,()=>false);assert.equal(fly(p,()=>false,()=>{throw Error('Hit through wall')}),false);
 const q=launch({x:2,y:5},'east',0);
 for(let i=0;i<6;i++)assert.equal(fly(q,()=>true,()=>false),true);
 assert.equal(fly(q,()=>true,()=>false),false);assert.equal(q.x,7);
 const a=initialArchive();a.sealed=true;const f=initialFighter();f.projectile=launch({x:7,y:7},'north',2);
 for(let i=0;i<3;i++)stepArchive(a,f,10,basicGear);
 assert.equal(a.enemies.sentinel.health,3);assert.equal(f.projectile,undefined);
 const wood=initialWoodland(),p2=initialFighter();wood.position={x:9,y:5};p2.projectile=launch(wood.position,'east',0);
 for(let i=0;i<3;i++)stepWoodland(wood,p2,10,basicGear);assert.equal(wood.enemy.health,10);
});
test('crafted arrows and bow wear are atomic, fork local, replayable and persisted mid-flight',async()=>{
 let {s,id}=bow();assert.equal(w(s).inventory.arrows[1],4);
 s=command(s,{type:'fork'});s=move(move(move(s,'north'),'east',6),'south');s=woods(s,'enter');
 s=command(s,{type:'shoot',aim:'east'});assert.equal(w(s).inventory.arrows[1],3);
 assert.equal(w(s).inventory.tools[id].durability,4);assert.equal(s.branches.root.worlds.arcane.inventory.arrows[1],4);
 assert.throws(()=>command(s,{type:'shoot',aim:'east'}),/Recover/);
 assert.deepEqual(await importSave(await exportSave(s)),s);
 const bad=structuredClone(s);w(bad).inventory.arrows[1]=4;assert.throws(()=>importLegacy(JSON.stringify(bad)),/Invalid inventory/);
 for(let i=0;i<8;i++)s=woods(s,'tick');assert.equal(w(s).woodland.fighters[1].projectile,undefined);
 const old=create();old.version=16;assert.deepEqual(importLegacy(JSON.stringify(old)),create());
 const v17=structuredClone(s);v17.version=17;assert.deepEqual(importLegacy(JSON.stringify(v17)),s);
});
test('farming mastery reduces time without creating extra wages',()=>{
 let s=move(create(),'south');
 for(let i=0;i<3;i++)s=command(s,{type:'farm'});
 const before=s.branches.root.day;s=command(s,{type:'farm'});assert.equal(s.branches.root.day,before+2);
});
