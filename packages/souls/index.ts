import { origins } from '../../content/worlds/lives.ts';
import type { GameState, Life } from '../simulation/schema.ts';

export const daysPerYear = 365;
export const adulthood = 16 * daysPerYear;

export function draw(seed: number, key: string): number {
  let hash = 2166136261;
  for (const character of `${seed}:${key}`) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }
  return hash >>> 0;
}

export function makeLife(seed: number, number: number, branch: string, world: string,
  day: number, entry: Life['entry']): Life {
  const traits = draw(seed, `life:${number}:${branch}:${world}`);
  const ageDays = entry === 'reincarnation' ? 0 : (18 + traits % 12) * daysPerYear;
  return {
    number, branch, world, enteredDay: day, entry, ageDays,
    lifespan: (72 + (traits >>> 8) % 18) * daysPerYear,
    strength: entry === 'reincarnation' ? 0 : 5 + traits % 6,
  };
}

export function currentLife(state: GameState): Life {
  return state.bodies[state.bodies.length - 1];
}

export function embodiedAdult(state: GameState): boolean {
  const life = currentLife(state);
  return !life.death && life.ageDays >= adulthood;
}

export function vesselEligibility(state: GameState, world: string): string | undefined {
  if (!Object.hasOwn(origins, world)) return 'Unknown world';
  const origin = origins[world];
  if (!currentLife(state).death && world === state.world) return 'Choose a vessel in another realm';
  if (state.soul.xp < origin.threshold) return `Requires ${origin.threshold} soul XP`;
  if (state.branches[state.active].events.some(event =>
    event.type === 'arrival' && event.world === world && event.data.life !== undefined)) {
    return 'This timeline has already used that vessel';
  }
}
