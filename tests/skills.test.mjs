import {test} from 'node:test';import assert from 'node:assert/strict';
import {create,command} from '../packages/simulation/index.ts';
import {exportSave,importSave,importLegacy} from '../packages/persistence/index.ts';
import {mastery,guardCost,manaDiscount,cooldownDiscount,skilledGear} from '../packages/simulation/skills.ts';
import {equipment,basicGear} from '../packages/combat/equipment.ts';
import {startGuard,initialFighter} from '../packages/combat/woodland.ts';
import {castWard,freshMagic} from '../packages/combat/magic.ts';
const move=(s,direction)=>command(s,{type:'move',direction});
const act=(s,operation,item='timber')=>command(s,{type:'resource',operation,item});
const w=s=>s.branches[s.active].worlds.arcane;
test('six actual timber gathers unlock double extraction without duplicating resources',async()=>{
 let s=move(create(),'west');
 for(let i=0;i<6;i++)s=act(s,'gather');
 s=move(s,'east');s=act(s,'deposit');s=act(s,'deposit');s=move(s,'west');s=act(s,'gather');
 assert.equal(w(s).inventory.timber,4);assert.equal(w(s).inventory.packs[1].timber,6);
 assert.equal(w(s).inventory.lockers[1].timber,2);assert.deepEqual(await importSave(await exportSave(s)),s);
 const invalid=structuredClone(s);invalid.branches.root.events.find(e=>e.type==='resource_transaction').data.skillBonus=true;
 assert.throws(()=>importLegacy(JSON.stringify(invalid)),/Invalid inventory/);
});
test('trading experience gives a limited sale premium while preserving finite crowns',async()=>{
 let s=move(create(),'south');for(let i=0;i<3;i++)s=command(s,{type:'farm'});s=move(s,'north');
 for(let i=0;i<3;i++){s=command(s,{type:'trade',action:'buy',item:'timber'});s=command(s,{type:'trade',action:'sell',item:'timber'});}
 s=command(s,{type:'trade',action:'buy',item:'timber'});const old=w(s).market.wallets[1];
 s=command(s,{type:'trade',action:'sell',item:'timber'});assert.equal(w(s).market.wallets[1],old+3);
 assert.equal(w(s).market.merchant+w(s).market.treasury+Object.values(w(s).market.wallets).reduce((a,b)=>a+b,0),84);
 assert.deepEqual(await importSave(await exportSave(s)),s);
});
test('earned combat receipts affect weapon damage, guard stamina and spell cost/cooldown',()=>{
 const events=[{id:'e1',world:'arcane',type:'tool_transaction',data:{life:1,toolAction:'make',toolKind:'sword'}}];
 for(let i=0;i<3;i++)events.push({world:'arcane',type:'equipment_wear',data:{life:1,tool:'e1'}},{world:'arcane',type:'guard_practice',data:{life:1}},{world:'arcane',type:'spell_cast',data:{life:1,spell:'ward'}});
 assert.equal(skilledGear({...basicGear,weapon:equipment.sword.weapon},'sword',events,1).weapon.damage,7);
 assert.equal(guardCost(events,1),1);const f=initialFighter();startGuard(f,guardCost(events,1));assert.equal(f.stamina,9);
 const m=freshMagic();castWard(m,manaDiscount(events,1),cooldownDiscount(events,1,'ward'));assert.equal(m.mana,5);assert.equal(m.recovery,11);
 assert.equal(manaDiscount(events,2),0);assert.equal(mastery(events,1,'spear'),0);
});
