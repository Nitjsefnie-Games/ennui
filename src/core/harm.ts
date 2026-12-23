import { keepLast } from './chronicle.ts';
import type { Habit, Lack, Life, Taken } from './types.ts';

/** So much of what was taken is remembered. A village has twenty people, and each can have been sent away from more than one place. */
const TAKEN = 64;

/** Remembers that something was taken, in the place of whoever took the same from there before. */
export function remember(taken: Taken[], x: Taken): void {
  const old = taken.findIndex((y) => y.less === x.less && y.what === x.what && y.p === x.p);
  if (old >= 0) taken.splice(old, 1);
  keepLast(taken, x, TAKEN);
}

/** A habit that had a hand in a lack: how much of what is missing it has taken, and the last of that. */
export interface Taker {
  h: Habit;
  n: number;
  last: Taken;
}

/**
 * The habits that have brought a lack about by what they took, those that took most of it first. Only what is missing still counts, for whoever was the last to
 * take it, and only those that stand as they stood then: one that has been rewritten, or rests, has been seen to.
 */
export function takers({ taken, habits }: Pick<Life, 'taken' | 'habits'>, p: string, { what, still }: Pick<Lack, 'what' | 'still'>): Taker[] {
  const all = new Map<number, Taker>();
  for (const x of taken.toReversed()) {
    const h = x.p === p && x.what === what && still(x.less) && habits.find((y) => y.id === x.by && y.on && y.made <= x.at);
    if (!h) continue;
    const old = all.get(h.id);
    if (old) old.n += 1;
    else all.set(h.id, { h, n: 1, last: x });
  }
  return [...all.values()].sort((a, b) => b.n - a.n || b.last.at - a.last.at);
}
