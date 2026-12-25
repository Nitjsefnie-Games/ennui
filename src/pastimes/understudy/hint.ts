import type { Hint } from '../hint.ts';
import { backsOf, type Understudy } from './rules.ts';
import { left } from './self.ts';

/** For the boredom test alone: somebody who sees what can be done tonight, takes the darkest way, and goes on. */
export const hint: Hint<Understudy> = {
  play(s): ReturnType<Hint<Understudy>['play']> {
    if (s.brought?.owed) return { key: 'bring', args: { question: left(s.brought)[0]! } };
    if (s.end === 3 && s.tonight) return { key: 'over' };
    if (s.own) return s.own.done ? { key: 'close' } : { key: 'find', args: { card: String(s.own.id), way: s.own.key } };
    if (s.slipped) return s.slipped.end === 'caught' && s.backs < backsOf(s) ? { key: 'leave' } : { key: 'on' };
    if (!s.tonight) return undefined;
    const [a] = s.open;
    if (s.tonight.goal.kind === 'whose') return { key: 'point', args: { card: String(a!.id) } };
    return s.none || s.hole || !a ? { key: 'leave' } : { key: 'slip', args: { habit: String(a.id), way: a.key } };
  },
};
