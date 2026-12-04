import {test} from 'node:test';
import assert from 'node:assert/strict';
import {command,create} from '../packages/simulation/index.ts';
import {exportSave,importSave,importLegacy} from '../packages/persistence/index.ts';
import {equipment,basicGear} from '../packages/combat/equipment.ts';
import {activeEquipment,handleTool,initialInventory,holdEstate,wearEquipment} from '../packages/resources/inventory.ts';
import {initialFighter,initialWoodland,startSwing,startGuard,stepWoodland} from '../packages/combat/woodland.ts';
const walk=(s,direction)=>command(s,{type:'move',direction});
const inv=s=>s.branches[s.active].worlds.arcane.inventory;
const act=(s,action)=>command(s,{type:'woodland',action});
function club(){
 let s=walk(create(),'west');s=command(s,{type:'resource',operation:'gather',item:'timber'});s=walk(s,'east');
 s=command(s,{type:'tool',operation:'make',kind:'club'});const id=Object.keys(inv(s).tools)[0];s=command(s,{type:'tool',operation:'equip',id});return {s,id};
}
test('weapon reach, timing, costs and defensive profiles differ',()=>{
 const spear={...basicGear,weapon:equipment.spear.weapon},woods=initialWoodland(),player=initialFighter();
 woods.position={x:8,y:5};assert.equal(startSwing(player,spear),true);assert.equal(player.stamina,6);
 assert.equal(stepWoodland(woods,player,0,spear).weaponHit,false);woods.enemy.x=10;
 assert.equal(stepWoodland(woods,player,0,spear).weaponHit,true);assert.equal(woods.enemy.health,10);assert.equal(player.cooldown,4);
 const sword=initialFighter();assert.equal(startSwing(sword,{...basicGear,weapon:equipment.sword.weapon}),true);assert.equal(sword.swing,1);
 const shielded=initialFighter();woods.position={x:9,y:5};woods.enemy.x=10;woods.enemy.windup=1;startGuard(shielded);
 assert.equal(stepWoodland(woods,shielded,0,{...basicGear,shield:true}).shieldHit,true);assert.equal(shielded.health,20);
 const armored=initialFighter();woods.enemy.windup=1;assert.equal(stepWoodland(woods,armored,0,{...basicGear,armor:true}).armorHit,true);assert.equal(armored.health,17);
 assert.equal(startSwing(armored,{...basicGear,armor:true}),true);assert.equal(armored.stamina,6);
});
test('body-owned club wears on hit with fork-local receipt and v12 migration',async()=>{
 let {s,id}=club();assert.equal(inv(s).packs['1'].timber,0);assert.equal(activeEquipment(inv(s),1,'main')[0],id);
 s=command(s,{type:'fork'});s=walk(s,'north');for(let i=0;i<6;i++)s=walk(s,'east');s=walk(s,'south');
 s=act(s,'enter');for(let i=0;i<3;i++)s=walk(s,'east');for(let i=0;i<4;i++)s=act(s,'tick');s=act(s,'attack');s=act(act(s,'tick'),'tick');
 assert.equal(inv(s).tools[id].durability,4);assert.equal(s.branches.root.worlds.arcane.inventory.tools[id].durability,5);
 assert.equal(s.branches[s.active].events.filter(e=>e.type==='equipment_wear').length,1);assert.deepEqual(await importSave(await exportSave(s)),s);
 const forged=structuredClone(s);inv(forged).tools[id].durability=5;assert.throws(()=>importLegacy(JSON.stringify(forged)),/Invalid inventory/);
 const old=create();old.version=12;assert.deepEqual(importLegacy(JSON.stringify(old)),create());
});
test('slot ownership, repair and estate custody',()=>{
 const i=initialInventory();i.packs['1']={timber:1,stone:1,brace:1};
 handleTool(i,'make',1,'e1','spear');handleTool(i,'make',1,'e2','shield');handleTool(i,'equip',1,'e1');handleTool(i,'equip',1,'e2');
 assert.equal(activeEquipment(i,1,'main')[0],'e1');assert.equal(activeEquipment(i,1,'off')[0],'e2');
 wearEquipment(i,1,'e1');i.packs['1'].timber=1;handleTool(i,'repair',1,'e1');assert.equal(i.tools.e1.durability,4);
 assert.equal(holdEstate(i,1),true);assert.equal(holdEstate(i,1),false);assert.equal(i.tools.e1.custody,'estate');assert.equal(activeEquipment(i,2,'main'),undefined);
 assert.throws(()=>handleTool(i,'retrieve',2,'e1'),/physical life/);
});
test('natural death records one unclaimed estate and rebirth does not transfer equipment',async()=>{
 let {s,id}=club();for(let k=0;k<9&&!s.bodies[0].death;k++)s=command(s,{type:'advance',days:3650});
 assert.ok(s.bodies[0].death);assert.equal(inv(s).tools[id].custody,'estate');assert.equal(s.branches[s.active].events.filter(e=>e.type==='equipment_estate').length,1);
 s=command(s,{type:'reincarnate'});assert.equal(activeEquipment(inv(s),2,'main'),undefined);assert.deepEqual(await importSave(await exportSave(s)),s);
});
