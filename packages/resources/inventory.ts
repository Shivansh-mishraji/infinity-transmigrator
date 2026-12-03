import { z } from 'zod';
import type { GameEvent } from '../simulation/schema.ts';

export const provisionsDefinition = {
  id: 'provisions', revision: 1, name: 'Provisions', unit: 'ration', category: 'food',
  maxPersonalStack: 12, material: 'Abstract fictional ration',
} as const;

export const items = {
  timber: { name: 'Timber', massGrams: 2000, unit: 'length', category: 'raw resource',
    material: 'Fictional settlement hardwood', description: 'Straight pieces of seasoned wood.' },
  stone: { name: 'Stone', massGrams: 3000, unit: 'piece', category: 'raw resource',
    material: 'Fictional settlement quarry stone', description: 'Hand-sized pieces from the quarry spoil.' },
  brace: { name: 'Timber brace', massGrams: 4000, unit: 'brace', category: 'processed material',
    material: 'Fictional settlement hardwood', description: 'A paired timber support fitted at the warehouse bench.' },
} as const;

const count = z.number().int().nonnegative();
export const itemId = z.enum(['timber', 'stone', 'brace']);
export type Item = z.infer<typeof itemId>;
const stack = z.record(itemId, count);
export const inventorySchema = z.object({
  timber: count.max(12), stone: count.max(10),
  packs: z.record(z.string().regex(/^[1-9]\d*$/), stack),
  lockers: z.record(z.string().regex(/^[1-9]\d*$/), stack),
});
export type Inventory = z.infer<typeof inventorySchema>;
export const initialInventory = (): Inventory => ({ timber: 12, stone: 10, packs: {}, lockers: {} });
export const packLimitGrams = 12000;
export const facility = { x: 8, y: 5 };
export const deposits = { timber: { x: 7, y: 5 }, stone: { x: 10, y: 5 } } as const;
export type Operation = 'gather' | 'deposit' | 'withdraw' | 'craft';

export function mass(balance: Inventory['packs'][string]) {
  return items.timber.massGrams * balance.timber +
    items.stone.massGrams * balance.stone + items.brace.massGrams * balance.brace;
}

type Balance = { quantity: number; capacity: number };

// Resolve both sides before writing. Callers bind accounts to authorized owners and locations.
export function moveQuantity(source: Balance, destination: Balance, quantity: number) {
  if (!Number.isSafeInteger(quantity) || quantity <= 0 || source === destination ||
      !Number.isSafeInteger(source.quantity) || !Number.isSafeInteger(destination.quantity) ||
      source.quantity < quantity || destination.quantity < 0 ||
      !Number.isSafeInteger(destination.quantity + quantity) ||
      destination.quantity + quantity > destination.capacity) throw new Error('Inventory transfer rejected');
  source.quantity -= quantity;
  destination.quantity += quantity;
}

export function provisionChange(account: { provisions: number }, difference: number) {
  const resident = { quantity: account.provisions, capacity: 12 };
  const external = { quantity: Math.max(0, difference), capacity: 12 };
  if (difference > 0) moveQuantity(external, resident, difference);
  if (difference < 0) moveQuantity(resident, external, -difference);
  account.provisions = resident.quantity;
}

export function transferProvisions(source: { provisions: number }, destination: { provisions: number }, quantity: number) {
  if (source === destination) throw new Error('Cannot transfer to the same provision account');
  const from = { quantity: source.provisions, capacity: 12 };
  const to = { quantity: destination.provisions, capacity: 12 };
  moveQuantity(from, to, quantity);
  source.provisions = from.quantity;
  destination.provisions = to.quantity;
}

export function transact(inventory: Inventory, operation: Operation, item: Item, life: number) {
  const owner = String(life);
  const empty = { timber: 0, stone: 0, brace: 0 };
  const pack = inventory.packs[owner] ?? { ...empty };
  const locker = inventory.lockers[owner] ?? { ...empty };
  if (operation === 'craft') {
    if (item !== 'brace' || pack.timber < 2) throw new Error('A brace requires two lengths of timber');
    // Two 2 kg lengths are transformed into one 4 kg brace at the bench.
    pack.timber -= 2;
    pack.brace++;
    inventory.packs[owner] = pack;
    return;
  }
  const fromPack = operation === 'deposit';
  if (operation === 'gather' && item === 'brace') throw new Error('A brace must be made at the bench');
  const raw = item === 'brace' ? 0 : inventory[item];
  const source = { quantity: fromPack ? pack[item] : operation === 'withdraw' ? locker[item] : raw, capacity: 12 };
  const destination = {
    quantity: fromPack ? locker[item] : pack[item],
    capacity: fromPack ? 24 : pack[item] + Math.floor((packLimitGrams - mass(pack)) / items[item].massGrams),
  };
  moveQuantity(source, destination, 1);
  if (operation === 'deposit') {
    pack[item] = source.quantity;
    locker[item] = destination.quantity;
    inventory.lockers[owner] = locker;
  } else {
    pack[item] = destination.quantity;
    if (operation === 'withdraw') {
      locker[item] = source.quantity;
      inventory.lockers[owner] = locker;
    } else if (item !== 'brace') inventory[item] = source.quantity;
  }
  inventory.packs[owner] = pack;
}

export function workSite(operation: Operation, item: Item) {
  return operation === 'gather' && item !== 'brace' ? deposits[item] : facility;
}

export function inventoryHistory(events: readonly GameEvent[], realm: string, lifeRealms: ReadonlyMap<number, string>) {
  const inventory = initialInventory();
  for (const event of events) {
    if (event.world !== realm || event.type !== 'resource_transaction') continue;
    const { item, operation, life } = event.data;
    if (!item || !operation || !life || lifeRealms.get(life) !== realm) throw new Error('Invalid resource owner or operation');
    const site = workSite(operation, item);
    if (event.data.x !== site.x || event.data.y !== site.y) throw new Error('Invalid resource location');
    transact(inventory, operation, item, life);
  }
  return inventory;
}
