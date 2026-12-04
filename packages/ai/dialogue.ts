import type { GameState } from '../simulation/schema.ts';

export function localGreeting(state: GameState, id: string): string {
  const timeline = state.branches[state.active];
  const resident = timeline.worlds[state.world].npcs.find(npc => npc.id === id);
  if (!resident?.alive) throw new Error('Unavailable character');
  const social = timeline.worlds[state.world].social?.resident[id];
  const memory = social?.memories.findLast(memory => memory.about === 'player');
  if ((social?.ties.player.hostility ?? 0) >= 30) return 'After our disputes, I need some distance.';
  if (memory?.kind === 'help') return 'I remember your help. What brings you back?';
  if (memory?.kind === 'challenge') return 'We have disagreed before. I’ll hear you out.';
  const action = resident.activity?.last?.action;
  if (action === 'recover') return 'I’m taking a rest. We can talk for a while.';
  if (action === 'work') return 'I’ve been earning provisions. I can spare a moment.';
  if (action === 'train') return 'I’ve been training. I still have some strength left.';
  return resident.biography;
}
