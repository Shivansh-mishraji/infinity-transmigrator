import { z } from 'zod';
import { worlds } from './index.ts';

const manifest = z.record(z.enum(worlds.map(world => world.id)),
  z.object({ availability: z.enum(['active', 'unreleased']), release: z.number().int().positive() }));
export const realmAvailability = manifest.parse({
  arcane: { availability: 'active', release: 1 },
  immortal: { availability: 'unreleased', release: 2 },
  shinobi: { availability: 'unreleased', release: 3 },
  modern: { availability: 'unreleased', release: 4 },
  awakening: { availability: 'unreleased', release: 5 },
  galactic: { availability: 'unreleased', release: 6 },
  divine: { availability: 'unreleased', release: 7 },
});

export const isActiveRealm = (id: string) =>
  Object.hasOwn(realmAvailability, id) && realmAvailability[id].availability === 'active';
