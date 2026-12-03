import { command, create } from '../packages/simulation/index.ts';
import { exportSave } from '../packages/persistence/index.ts';

for (const years of [1, 10, 50, 100]) {
  let state = command(create(), { type: 'intervene', action: 'help', id: 'arcane:hero' });
  state = command(state, { type: 'fork' });
  global.gc?.();
  const heap = process.memoryUsage().heapUsed;
  const start = performance.now();
  for (let left = years * 365; left > 0; left -= 3650) {
    state = command(state, { type: 'advance', days: Math.min(left, 3650) });
  }
  const simulationMs = performance.now() - start;
  const save = await exportSave(state);
  global.gc?.();
  const timelines = Object.values(state.branches);
  const worlds = timelines.flatMap(timeline => Object.values(timeline.worlds));
  console.log(JSON.stringify({
    years,
    simulationMs: Number(simulationMs.toFixed(2)),
    retainedHeapDeltaBytes: process.memoryUsage().heapUsed - heap,
    saveBytes: Buffer.byteLength(save),
    events: timelines.reduce((count, timeline) => count + timeline.events.length, 0),
    livingResidents: worlds.reduce((count, world) => count + world.npcs.filter(npc => npc.alive).length +
      Number(Boolean(world.dependent) && world.resident?.died === undefined), 0),
  }));
}
