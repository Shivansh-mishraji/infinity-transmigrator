import { gameSchema, parseGame, type GameState } from '../simulation/schema.ts';

const maxBytes = 5 * 1024 * 1024;
export const slots = ['journey-1', 'journey-2', 'journey-3'] as const;
export type Slot = typeof slots[number];
type Snapshot = { format: 1; payload: string; digest: string };
type Record = { slot: Slot; revision: number; current: Snapshot; backup?: Snapshot };
export type LoadedSave = { state: GameState; revision: number; recovered: boolean };

function bytes(payload: string) {
  if (payload.length > maxBytes) throw new Error('Save exceeds 5 MiB');
  const data = new TextEncoder().encode(payload);
  if (data.byteLength > maxBytes) throw new Error('Save exceeds 5 MiB');
  return data;
}

async function digest(payload: string) {
  const hash = await crypto.subtle.digest('SHA-256', bytes(payload));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function importLegacy(payload: string): GameState {
  bytes(payload);
  return parseGame(JSON.parse(payload));
}

async function encode(state: GameState): Promise<Snapshot> {
  const payload = JSON.stringify(gameSchema.parse(state));
  return { format: 1, payload, digest: await digest(payload) };
}

async function decode(value: unknown) {
  if (typeof value !== 'object' || value === null) throw new Error('Missing snapshot');
  const snapshot = value as Partial<Snapshot>;
  if (snapshot.format !== 1 || typeof snapshot.payload !== 'string' ||
      snapshot.digest !== await digest(snapshot.payload)) throw new Error('Invalid snapshot');
  return importLegacy(snapshot.payload);
}

export async function exportSave(state: GameState) {
  return JSON.stringify(await encode(state));
}

export async function importSave(content: string) {
  // JSON adds escaping around the inner payload, so bound both independently.
  if (content.length > 2 * maxBytes + 128) throw new Error('Save export is too large');
  return decode(JSON.parse(content));
}

function request<T>(operation: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result);
    operation.onerror = () => reject(operation.error);
  });
}

export async function openSaves(name = 'infinity-transmigrator') {
  const opening = indexedDB.open(name, 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore('slots', { keyPath: 'slot' });
  const db = await request(opening);
  db.onversionchange = () => db.close();

  return {
    close: () => db.close(),

    async load(slot: Slot): Promise<LoadedSave | undefined> {
      const record: Record | undefined = await request(db.transaction('slots').objectStore('slots').get(slot));
      if (!record) return undefined;
      try {
        return { state: await decode(record.current), revision: record.revision, recovered: false };
      } catch {
        return { state: await decode(record.backup), revision: record.revision, recovered: true };
      }
    },

    async save(slot: Slot, state: GameState, expectedRevision: number, recovered = false): Promise<number> {
      const current = await encode(state);
      return new Promise((resolve, reject) => {
        const transaction = db.transaction('slots', 'readwrite');
        const store = transaction.objectStore('slots');
        const read = store.get(slot);
        const revision = expectedRevision + 1;
        let conflict = false;
        read.onsuccess = () => {
          const previous: Record | undefined = read.result;
          if ((previous?.revision ?? 0) !== expectedRevision) {
            conflict = true;
            transaction.abort();
            return;
          }
          store.put({ slot, revision, current, backup: recovered ? previous?.backup : previous?.current });
        };
        transaction.oncomplete = () => resolve(revision);
        transaction.onabort = () => reject(conflict ? new Error('Save changed in another tab. Reload and retry.') :
          transaction.error ?? new Error('Save transaction aborted'));
      });
    },
  };
}
