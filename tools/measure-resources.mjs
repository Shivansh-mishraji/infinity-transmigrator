import { command, create } from '../packages/simulation/index.ts';
import { exportSave, importSave } from '../packages/persistence/index.ts';

for (const supported of [true, false]) {
  let state = create(1);
  if (supported) state = command(state, { type: 'intervene', action: 'help', id: 'arcane:hero' });
  state = command(state, { type: 'fork' });

  const start = performance.now();
  for (let turn = 0; turn < 6; turn++) {
    state = command(state, { type: 'move', direction: 'west' });
    for (let load = 0; load < 2; load++) state = command(state, { type: 'resource', operation: 'gather', item: 'timber' });
    state = command(state, { type: 'move', direction: 'east' });
    state = command(state, { type: 'resource', operation: 'craft', item: 'brace' });
    state = command(state, { type: 'resource', operation: 'deposit', item: 'brace' });
  }
  const transactionsMs = performance.now() - start;
  const elapsed = state.branches[state.active].day;
  const simStart = performance.now();
  for (let remaining = 36500 - elapsed; remaining > 0; remaining -= 3650) {
    state = command(state, { type: 'advance', days: Math.min(remaining, 3650) });
  }
  const simulationMs = performance.now() - simStart;
  const encodedStart = performance.now();
  const payload = await exportSave(state);
  const exportMs = performance.now() - encodedStart;
  const loadStart = performance.now();
  await importSave(payload);
  const loadMs = performance.now() - loadStart;
  const selected = state.branches[state.active].worlds.arcane;
  console.log(JSON.stringify({
    supported, years: 100, transactions: 24, transactionsMs: Math.round(transactionsMs),
    simulationMs: Math.round(simulationMs), exportMs: Math.round(exportMs), loadMs: Math.round(loadMs),
    saveBytes: Buffer.byteLength(payload), livingResidents: selected.population.active.length,
    remainingTimber: selected.inventory.timber, rootTimber: state.branches.root.worlds.arcane.inventory.timber,
  }));
}
