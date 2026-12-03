import type { GameState } from '../simulation/schema.ts';

export function localGreeting(state: GameState, id: string): string {
  const timeline = state.branches[state.active];
  const resident = timeline.worlds[state.world].npcs.find(npc => npc.id === id);
  if (!resident?.alive) throw new Error('Unavailable character');
  const memory = timeline.events.findLast(event =>
    event.data.npc === id && (event.type === 'help' || event.type === 'challenge'));
  if (memory?.type === 'help') return 'I remember your help. What brings you back?';
  if (memory?.type === 'challenge') return 'We have disagreed before. I’ll hear you out.';
  const action = resident.activity?.last?.action;
  if (action === 'recover') return 'I’m taking a rest. We can talk for a while.';
  if (action === 'work') return 'I’ve been earning provisions. I can spare a moment.';
  if (action === 'train') return 'I’ve been training. I still have some strength left.';
  return resident.biography;
}
