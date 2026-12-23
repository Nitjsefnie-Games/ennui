import type { Habit, Lack, Life, Taken } from './types.ts';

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
  const seen = new Set<string>();
  const all = new Map<number, Taker>();
  for (const x of taken.toReversed()) {
    if (x.p !== p || x.what !== what || seen.has(x.less)) continue;
    seen.add(x.less);
    const h = still(x.less) && habits.find((y) => y.id === x.by && y.on && y.made <= x.at);
    if (!h) continue;
    const old = all.get(h.id);
    if (old) old.n += 1;
    else all.set(h.id, { h, n: 1, last: x });
  }
  return [...all.values()].sort((a, b) => b.n - a.n || b.last.at - a.last.at);
}
