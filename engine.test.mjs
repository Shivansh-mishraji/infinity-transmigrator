import {test} from 'node:test';import assert from 'node:assert/strict';import {create,command} from './engine.mjs';
test('seven worlds',()=>assert.equal(Object.keys(create().branches.root.worlds).length,7));
test('branch isolation and divergence',()=>{let s=command(create(),{type:'fork'});s=command(s,{type:'intervene',id:'arcane:hero',action:'help'});s=command(s,{type:'advance',days:270});assert.equal(s.branches.root.worlds.arcane.npcs[0].trust,0);assert.ok(s.branches[s.active].events.some(e=>e.type==='crisis_averted'));assert.ok(s.branches.root.events.some(e=>e.type==='crisis'));});
test('travel gate',()=>assert.throws(()=>command(create(),{type:'travel',world:'modern'})));
test('travel preserves soul',()=>{let s=command(create(),{type:'train',days:30});s=command(s,{type:'travel',world:'modern'});assert.equal(s.soul.xp,30);assert.equal(s.soul.life,2)});
test('reincarnation',()=>assert.equal(command(create(),{type:'reincarnate'}).soul.life,2));
test('input immutable',()=>{let s=create();command(s,{type:'advance',days:90});assert.equal(s.branches.root.day,0)});
test('roundtrip',()=>{let s=command(create(),{type:'fork'});assert.deepEqual(JSON.parse(JSON.stringify(s)),s)});
test('invalid duration',()=>assert.throws(()=>command(create(),{type:'advance',days:-1})));
