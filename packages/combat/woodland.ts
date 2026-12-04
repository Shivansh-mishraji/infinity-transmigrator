import {projectileSchema,fly} from './projectile.ts';
import { freshMagic, magicSchema, tickMagic, wardDefinition } from './magic.ts';
import { z } from 'zod';
import { attackCost,basicGear,equipment,type Gear } from './equipment.ts';

export const woodlandTerrain = [
  '#################',
  '##..#...#......##',
  '#...#..........##',
  '#.......#......##',
  '###.##.........##',
  '#...............#',
  '#....#.........##',
  '#.#.....#..#...##',
  '##....#.....#####',
  '#################',
];
export const villageGate = { x: 14, y: 5 };
export const woodlandGate = { x: 2, y: 5 };
export const balmPatch = { x: 6, y: 7 };
export const combatStepMs = 250;
export const enemyName = 'Bramble husk';
const count = z.number().int().nonnegative();
const point = z.object({ x: count, y: count });
const fighter = z.object({
  projectile:projectileSchema.optional(),magic: magicSchema.optional(), balm: count.max(3), health: count.max(20), stamina: count.max(10), swing: count.max(2), cooldown: count.max(4), guard: count.max(3),
});
export const woodlandSchema = z.object({
  visitor: z.number().int().positive().optional(),
  position: point,
  fighters: z.record(z.string().regex(/^[1-9]\d*$/), fighter),
  enemy: point.extend({ health: count.max(14), windup: count.max(3), cooldown: count.max(4) }),
  loot: z.number().int().positive().optional(), herbs: count.max(3),
});
export type Woodland = z.infer<typeof woodlandSchema>;
export type Fighter = z.infer<typeof fighter>;
type Point = z.infer<typeof point>;

export const initialFighter = (): Fighter => ({ magic: freshMagic(), balm: 0, health: 20, stamina: 10, swing: 0, cooldown: 0, guard: 0 });
export const initialWoodland = (): Woodland => ({
  position: { ...woodlandGate }, herbs: 3, fighters: {}, enemy: { x: 10, y: 5, health: 14, windup: 0, cooldown: 0 },
});
export const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const woodlandWalkable = (x: number, y: number) => woodlandTerrain[y]?.[x] === '.';

export function startSwing(player: Fighter,gear:Gear=basicGear) {
  const cost=attackCost(gear);
  if (gear.weapon.ranged||player.projectile||player.swing || player.cooldown || player.stamina < cost) return false;
  player.stamina -= cost;
  player.swing = gear.weapon.windup;
  return true;
}

export function startGuard(player: Fighter,cost=2) {
  if (player.guard || player.stamina < cost || player.swing) return false;
  player.stamina -= cost;
  player.guard = 3;
  return true;
}

// One authoritative step. Outcomes depend on positions at impact, never on frame count.
export function stepWoodland(woods: Woodland, player: Fighter, strength: number, equipped: boolean|Gear) {
  const gear=typeof equipped==='boolean'?{...basicGear,weapon:equipped?equipment.drawknife.weapon!:basicGear.weapon}:equipped;
  const enemy = woods.enemy;
  let weaponHit=false,shieldHit=false,armorHit=false,guardedHit=false;
  const gap = distance(woods.position, enemy);
  const beforeEnemy = enemy.health;
  const beforePlayer = player.health;
  const mending=player.magic?.mending===1;
  const warded = player.magic ? tickMagic(player.magic) : false;
  if(mending)player.health=Math.min(20,player.health+5);
  if (player.cooldown) player.cooldown--;
  if(player.projectile&&!fly(player.projectile,woodlandWalkable,(x,y,damage)=>{
    if(enemy.health>0&&enemy.x===x&&enemy.y===y){enemy.health=Math.max(0,enemy.health-damage);return true;}return false;
  }))delete player.projectile;
  if (player.swing && --player.swing === 0) {
    player.cooldown=gear.weapon.recovery;
    const clear=gap===1||(gap===2&&gear.weapon.reach===2&&(woods.position.x===enemy.x||woods.position.y===enemy.y)&&woodlandWalkable((woods.position.x+enemy.x)/2,(woods.position.y+enemy.y)/2));
    if(enemy.health>0&&clear&&gap<=gear.weapon.reach){weaponHit=true;enemy.health=Math.max(0,enemy.health-gear.weapon.damage-Math.min(2,Math.floor(strength/20)));}
  }
  const guarded = player.guard > 0;
  if (player.guard) player.guard--;
  if (!guarded && !player.swing) player.stamina = Math.min(10, player.stamina + 1);

  if (enemy.health > 0) {
    if (enemy.windup) {
      if (--enemy.windup === 0) {
        if(gap===1){guardedHit=guarded;let damage=Math.max(0,(guarded?1:5)-(warded?wardDefinition.absorption:0));
          if(guarded&&gear.shield&&damage>0){damage=0;shieldHit=true;}
          if(!guarded&&gear.armor&&damage>0){damage=Math.max(0,damage-2);armorHit=true;}
          player.health=Math.max(0,player.health-damage);}
        enemy.cooldown = 4;
      }
    } else if (enemy.cooldown) {
      enemy.cooldown--;
    } else if (gap === 1) {
      enemy.windup = 3;
    } else if (gap <= 5) {
      const dx = Math.sign(woods.position.x - enemy.x);
      const dy = Math.sign(woods.position.y - enemy.y);
      if (dx && woodlandWalkable(enemy.x + dx, enemy.y)) enemy.x += dx;
      else if (dy && woodlandWalkable(enemy.x, enemy.y + dy)) enemy.y += dy;
    }
  }
  return { defeated: beforeEnemy > 0 && enemy.health === 0, died: beforePlayer > 0 && player.health === 0,weaponHit,shieldHit,armorHit,guardedHit };
}
