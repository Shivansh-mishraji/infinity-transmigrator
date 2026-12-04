import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { create, command } from '../packages/simulation/index.ts';
import { exportSave, importLegacy, importSave, openSaves } from '../packages/persistence/index.ts';

test('v0.1 JSON validates and portable snapshots preserve historical branches', async () => {
  let state = command(create(), { type: 'advance', days: 270 });
  state = command(state, { type: 'fork' });
  state = command(state, { type: 'move', direction: 'east' });
  assert.deepEqual(importLegacy(JSON.stringify(state)), state);
  assert.deepEqual(await importSave(await exportSave(state)), state);

  const file = JSON.parse(await exportSave(state));
  file.payload = file.payload.replace('"seed":1', '"seed":2');
  await assert.rejects(importSave(JSON.stringify(file)), /Invalid snapshot/);
});

test('legacy migration rejects missing worlds, invalid coordinates, and dangling histories', () => {
  const missing = create();
  delete missing.branches.root.worlds.arcane;
  assert.throws(() => importLegacy(JSON.stringify(missing)));
  const position = create();
  position.branches.root.worlds.arcane.position = { x: 0, y: 0 };
  assert.throws(() => importLegacy(JSON.stringify(position)), /walkable/);
  const history = command(create(), { type: 'advance', days: 90 });
  history.branches.root.events[0].parents.push('e999');
  assert.throws(() => importLegacy(JSON.stringify(history)), /event history/);
});

test('independent slots and atomic revision checks across connections', async t => {
  const left = await openSaves('concurrent');
  const right = await openSaves('concurrent');
  t.after(() => { left.close(); right.close(); });
  const results = await Promise.allSettled([
    left.save('journey-1', create(10), 0),
    right.save('journey-1', create(20), 0),
  ]);
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
  assert.match(results.find(result => result.status === 'rejected').reason.message, /another tab/);
  const { state, revision } = await right.load('journey-1');
  assert.equal(revision, 1);
  assert.ok(state.seed === 10 || state.seed === 20);
  assert.equal(await right.load('journey-2'), undefined);
  await left.save('journey-2', create(30), 0);
  assert.equal((await right.load('journey-2')).state.seed, 30);
});

test('damaged current snapshot falls back to previous transaction and stays recoverable', async t => {
  const saves = await openSaves('recovery');
  t.after(() => saves.close());
  const opening = indexedDB.open('recovery', 1);
  const db = await new Promise(resolve => { opening.onsuccess = () => resolve(opening.result); });
  t.after(() => db.close());
  async function corrupt() {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction('slots', 'readwrite');
      const table = transaction.objectStore('slots');
      const read = table.get('journey-1');
      read.onsuccess = () => table.put({ ...read.result, current: {} });
      transaction.oncomplete = resolve;
      transaction.onabort = reject;
    });
  }
  await saves.save('journey-1', create(10), 0);
  await saves.save('journey-1', create(20), 1);
  await corrupt();
  const loaded = await saves.load('journey-1');
  assert.equal(loaded.recovered, true);
  assert.equal(loaded.state.seed, 10);
  await saves.save('journey-1', create(30), loaded.revision, loaded.recovered);
  await corrupt();
  assert.equal((await saves.load('journey-1')).state.seed, 10);
});

test('an existing v1 IndexedDB snapshot passes digest validation before migration', async t => {
  const { bodies, ...old } = command(create(), { type: 'train', days: 30 });
  const payload = JSON.stringify({ ...old, version: 1 });
  const hashed = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));
  const digest = Buffer.from(hashed).toString('hex');
  const saves = await openSaves('v1-snapshot');
  t.after(() => saves.close());
  const opening = indexedDB.open('v1-snapshot', 1);
  const db = await new Promise(resolve => { opening.onsuccess = () => resolve(opening.result); });
  t.after(() => db.close());
  await new Promise((resolve, reject) => {
    const transaction = db.transaction('slots', 'readwrite');
    transaction.objectStore('slots').put({ slot: 'journey-1', revision: 7, current: { format: 1, payload, digest } });
    transaction.oncomplete = resolve;
    transaction.onabort = reject;
  });
  const loaded = await saves.load('journey-1');
  assert.equal(loaded.revision, 7);
  assert.equal(loaded.state.version, 17);
  assert.equal(loaded.state.soul.xp, 30);
  assert.equal(loaded.state.bodies[0].entry, 'legacy');
  assert.equal(await saves.save('journey-1', loaded.state, loaded.revision), 8);
});
