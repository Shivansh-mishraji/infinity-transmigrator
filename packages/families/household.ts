import type { GameEvent } from '../simulation/schema.ts';

export const names: Readonly<Record<string, string>> = {
  shinobi: 'Hana Reed', modern: 'Sam Vale', arcane: 'Nell Beck',
  immortal: 'Mei Stone', awakening: 'Tess Ward', galactic: 'Ren Vela', divine: 'Ione Dusk',
};

export type Dependent = { id: string; guardian: string; admitted: number; adult: boolean };

export function traceDependent(events: readonly GameEvent[], realm: string): Dependent | undefined {
  let dependent: Dependent | undefined;
  for (const event of events) {
    if (event.world !== realm) continue;
    if (event.type === 'dependent_joined') {
      dependent = { id: event.id, guardian: event.data.npc!, admitted: event.day, adult: false };
    } else if (dependent && event.type === 'dependent_guardian') {
      dependent.guardian = event.data.npc!;
    } else if (dependent && event.type === 'dependent_adult') {
      dependent.adult = true;
    }
  }
  return dependent;
}
