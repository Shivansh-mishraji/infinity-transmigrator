import {test} from 'node:test';import assert from 'node:assert/strict';
import {create,command} from '../packages/simulation/index.ts';
import {residence} from '../packages/simulation/residence.ts';
import {exportSave,importSave,importLegacy} from '../packages/persistence/index.ts';
test('work qualifies a physical life for one branch-local cooperative room',async()=>{
 let s=create();assert.throws(()=>command(s,{type:'residence'}),/field shift/);
 s=command(s,{type:'move',direction:'south'});s=command(s,{type:'farm'});s=command(s,{type:'move',direction:'north'});
 s=command(s,{type:'fork'});s=command(s,{type:'residence'});
 assert.equal(residence(s.branches[s.active].events,1).occupied,true);assert.equal(residence(s.branches.root.events,1).occupied,false);
 assert.throws(()=>command(s,{type:'residence'}),/field shift/);assert.deepEqual(await importSave(await exportSave(s)),s);
 const forged=structuredClone(s);forged.branches[forged.active].events.find(e=>e.type==='residence_claim').parents=[];
 assert.throws(()=>importLegacy(JSON.stringify(forged)),/residence history/);
 for(let i=0;i<9&&!s.bodies[0].death;i++)s=command(s,{type:'advance',days:3650});
 assert.equal(residence(s.branches[s.active].events,1).occupied,false);s=command(s,{type:'reincarnate'});
 assert.equal(residence(s.branches[s.active].events,2).qualified,false);
});
