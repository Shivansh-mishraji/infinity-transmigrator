import {test} from 'node:test';
import assert from 'node:assert/strict';
import {create,command} from '../packages/simulation/index.ts';
import {exportSave,importSave,importLegacy} from '../packages/persistence/index.ts';
import {activeEquipment} from '../packages/resources/inventory.ts';
const w=s=>s.branches[s.active].worlds.arcane;
function club(){let s=command(create(),{type:'move',direction:'west'});s=command(s,{type:'resource',operation:'gather',item:'timber'});s=command(s,{type:'move',direction:'east'});s=command(s,{type:'tool',operation:'make',kind:'club'});return s;}
function death(s){for(let i=0;i<9&&!s.bodies[0].death;i++)s=command(s,{type:'advance',days:3650});return s;}
test('a living named beneficiary receives one stable equipment identity and rebirth gets no gear',async()=>{
 let s=club();const id=Object.keys(w(s).inventory.tools)[0];
 s=command(s,{type:'will',npc:'arcane:hero'});s=command(s,{type:'fork'});s=death(s);
 const item=w(s).inventory.tools[id];assert.equal(item.custody,'beneficiary');assert.equal(item.beneficiary,'arcane:hero');
 assert.equal(s.branches[s.active].events.filter(e=>e.type==='equipment_inheritance').length,1);
 assert.equal(s.branches.root.worlds.arcane.inventory.tools[id].custody,'pack');
 const reborn=command(s,{type:'reincarnate'});assert.equal(activeEquipment(w(reborn).inventory,2,'main'),undefined);
 assert.deepEqual(await importSave(await exportSave(reborn)),reborn);
 const invalid=structuredClone(s);w(invalid).inventory.tools[id].beneficiary='arcane:rival';
 assert.throws(()=>importLegacy(JSON.stringify(invalid)),/Invalid inventory/);
});
test('revoking a will leaves the item unclaimed',()=>{
 let s=club();s=command(s,{type:'will',npc:'arcane:hero'});s=command(s,{type:'will'});s=death(s);
 assert.equal(Object.values(w(s).inventory.tools)[0].custody,'estate');assert.equal(s.branches[s.active].events.filter(e=>e.type==='equipment_inheritance').length,0);
});
