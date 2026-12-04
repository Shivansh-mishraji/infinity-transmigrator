import {test} from 'node:test';import assert from 'node:assert/strict';
import {create,command} from '../packages/simulation/index.ts';
import {defaultProfile} from '../packages/souls/profile.ts';
import {exportSave,importSave} from '../packages/persistence/index.ts';
test('background choices affect body strength and specialty; appearance persists',async()=>{
 const base=create(11),farmer=create(11,'arcane','Rowan',{...defaultProfile,background:'farmhand',skin:'deep',hair:'long'});
 assert.equal(farmer.bodies[0].strength,base.bodies[0].strength+2);
 let s=command(farmer,{type:'move',direction:'south'});
 for(let i=0;i<3;i++)s=command(s,{type:'farm'});
 assert.equal(s.branches.root.day,8);assert.deepEqual(await importSave(await exportSave(s)),s);
 assert.throws(()=>create(1,'arcane','Bad',{...defaultProfile,skin:'invalid'}));
});
