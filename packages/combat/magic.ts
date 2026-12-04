import { z } from 'zod';

export const wardDefinition = Object.freeze({
  id: 'vesper-ward', realm: 'arcane', name: 'Vesper Ward', discipline: 'abjuration',
  target: 'self', manaCost: 4, preparationSteps: 2, durationSteps: 8, cooldownSteps: 12, absorption: 3,
} as const);
const count = z.number().int().nonnegative();
export const magicSchema = z.object({
  mana: count.max(8),
  preparing: count.max(wardDefinition.preparationSteps),
  remaining: count.max(wardDefinition.durationSteps),
  recovery: count.max(wardDefinition.cooldownSteps),mending:count.max(2).optional(),
});
type Magic = z.infer<typeof magicSchema>;
export const freshMagic = (): Magic => ({ mana: 8, preparing: 0, remaining: 0, recovery: 0 });

export function castWard(magic: Magic,manaDiscount=0,cooldownDiscount=0): boolean {
  const spell = wardDefinition;
  if (magic.preparing || magic.remaining || magic.recovery || magic.mana < spell.manaCost-manaDiscount) return false;
  magic.mana -= spell.manaCost-manaDiscount;
  magic.preparing = spell.preparationSteps;
  magic.recovery = spell.cooldownSteps-cooldownDiscount;
  return true;
}

export const mendingDefinition={name:'Mending Light',cost:3,windup:2,recovery:8,healing:5} as const;
export function castMending(magic:Magic,health:number,learned:boolean,strength:number,manaDiscount=0,cooldownDiscount=0){
 if(!learned||strength<5||health>=20||magic.mana<3-manaDiscount||magic.recovery||magic.preparing||magic.remaining||magic.mending)return false;
 magic.mana-=3-manaDiscount;magic.mending=2;magic.recovery=8-cooldownDiscount;return true;
}
export function tickMagic(magic: Magic): boolean {
  if(magic.mending)magic.mending--;
  if (magic.recovery) magic.recovery--;
  if (magic.preparing && --magic.preparing === 0) magic.remaining = wardDefinition.durationSteps;
  const active = magic.remaining > 0;
  if (active) magic.remaining--;
  return active;
}
