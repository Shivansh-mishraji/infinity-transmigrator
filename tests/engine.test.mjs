import {test} from 'node:test';import assert from 'node:assert/strict';import {create,command} from '../packages/simulation/index.ts';
test('seven worlds',()=>assert.equal(Object.keys(create().branches.root.worlds).length,7));
test('branch isolation and divergence',()=>{let s=command(create(),{type:'fork'});s=command(s,{type:'intervene',id:'arcane:hero',action:'help'});s=command(s,{type:'advance',days:270});assert.equal(s.branches.root.worlds.arcane.npcs[0].trust,0);assert.ok(s.branches[s.active].events.some(e=>e.type==='crisis_averted'));assert.ok(s.branches.root.events.some(e=>e.type==='crisis'));});
test('travel gate',()=>assert.throws(()=>command(create(),{type:'travel',world:'modern'})));
test('travel preserves soul',()=>{let s=command(create(),{type:'train',days:30});s=command(s,{type:'travel',world:'modern'});assert.equal(s.soul.xp,30);assert.equal(s.soul.life,2)});
test('reincarnation',()=>assert.equal(command(create(),{type:'reincarnate'}).soul.life,2));
test('input immutable',()=>{let s=create();command(s,{type:'advance',days:90});assert.equal(s.branches.root.day,0)});
test('roundtrip',()=>{let s=command(create(),{type:'fork'});assert.deepEqual(JSON.parse(JSON.stringify(s)),s)});
test('invalid duration',()=>assert.throws(()=>command(create(),{type:'advance',days:-1})));

test('seeded simulation has stable results across time-step partitions', () => {
  const advance = (state, days) => command(state, { type: 'advance', days });
  const fork = command(create(101), { type: 'fork' });
  assert.deepEqual(advance(fork, 730), advance(advance(fork, 97), 633));
  const skills = state => Object.values(state.branches.root.worlds).flatMap(world => world.npcs.map(npc => npc.skill));
  assert.notDeepEqual(skills(advance(create(101), 730)), skills(advance(create(102), 730)));
});

test('walking collides with water and forks inherit independent positions', () => {
  const nearWater = command(create(), { type: 'move', direction: 'north' });
  assert.equal(command(nearWater, { type: 'move', direction: 'north' }), nearWater);
  const fork = command(nearWater, { type: 'fork' });
  const walked = command(fork, { type: 'move', direction: 'east' });
  assert.deepEqual(walked.branches.root.worlds.arcane.position, { x: 8, y: 4 });
  assert.deepEqual(walked.branches[walked.active].worlds.arcane.position, { x: 9, y: 4 });
});
