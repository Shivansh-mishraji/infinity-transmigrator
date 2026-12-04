import { command, create } from '../packages/simulation/index.ts';
import { exportSave, importSave } from '../packages/persistence/index.ts';

for (const [scenario, seed, horizons] of [
  ['supported', 1, [1, 10, 50, 100, 250, 500, 1000]],
  ['supported', 41, [100, 250, 500]],
  ['crisis', 41, [100]],
]) {
  let state = create(seed);
  if (scenario === 'supported') state = command(state, { type: 'intervene', action: 'help', id: 'arcane:hero' });
  state = command(state, { type: 'fork' });
  let previous = 0;
  let simulationMs = 0;
  for (const years of horizons) {
    const start = performance.now();
    for (let left = (years - previous) * 365; left > 0; left -= 3650) {
      state = command(state, { type: 'advance', days: Math.min(left, 3650) });
    }
    simulationMs += performance.now() - start;
    previous = years;
    const save = await exportSave(state);
    const loadStart = performance.now();
    await importSave(save);
    const loadMs = performance.now() - loadStart;
    global.gc?.();
    const branchStart = performance.now();
    command(state, { type: 'fork' });
    const forkMs = performance.now() - branchStart;
    const timeline = state.branches.root;
    const { active, archive } = timeline.worlds.arcane.population;
    console.log(JSON.stringify({
      scenario, seed, years, livingArcaneResidents: active.length, historicalArcaneResidents: active.length + archive.length,
      births: [...active, ...archive].filter(person => person.parents.length).length, deaths: archive.length,
      highestGeneration: Math.max(0, ...[...active, ...archive].map(person => person.generation)),
      twoTimelineSaveBytes: Buffer.byteLength(save), rootEvents: timeline.events.length,
      simulationMs: Math.round(simulationMs), loadMs: Math.round(loadMs), forkMs: Math.round(forkMs),
      heapBytesAfterGC: process.memoryUsage().heapUsed,
    }));
  }
}
