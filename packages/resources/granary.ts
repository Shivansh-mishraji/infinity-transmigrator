import { z } from 'zod';
import { moveQuantity } from './inventory.ts';

const count = z.number().int().nonnegative();
export const initialRations = 24;
export const granaryCapacity = 60;
export const granarySchema = z.object({
  stock: count.max(granaryCapacity),
  harvested: count,
  paid: count,
});
export type Granary = z.infer<typeof granarySchema>;
export const initialGranary = (): Granary => ({ stock: initialRations, harvested: 0, paid: 0 });

// Harvest output is capped by fertile plots, handling capacity, and disruption.
export function harvest(grain: Granary, yieldRations: number) {
  const deposited = Math.min(yieldRations, granaryCapacity - grain.stock);
  grain.stock += deposited;
  grain.harvested += deposited;
}

export function payRations(grain: Granary, account: { provisions: number }, requested: number): number {
  const source = { quantity: grain.stock, capacity: granaryCapacity };
  const destination = { quantity: account.provisions, capacity: 12 };
  const quantity = Math.min(requested, source.quantity, destination.capacity - destination.quantity);
  if (quantity <= 0) return 0;
  moveQuantity(source, destination, quantity);
  grain.stock = source.quantity;
  grain.paid += quantity;
  account.provisions = destination.quantity;
  return quantity;
}

export type Wage = { available: () => number; pay: (account: { provisions: number }, quantity: number) => number };

export function wagesFrom(grain: Granary): Wage {
  return { available: () => grain.stock, pay: (account, quantity) => payRations(grain, account, quantity) };
}
