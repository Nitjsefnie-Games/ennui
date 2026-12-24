import type { Pastime } from '../core/types.ts';
import type { Line } from '../twists/telling.ts';

/**
 * Of each of several stories, one after the other, the line that somebody would want to read again: rather one that nobody is the worse for, of another place than the one before it, and
 * then whatever weighs most. Nothing is there twice while there is anything else.
 */
export function bestOf(pastimes: ReadonlyMap<string, Pick<Pastime, 'tales'>>, stories: readonly (readonly Line[])[]): (Line | undefined)[] {
  const used = new Set<string>();
  let last = '';
  return stories.map((lines) => {
    const rank = ({ t, short }: Line) => [Number(!used.has(`${t.p}.${t.kind}`)), Number(!short), Number(!pastimes.get(t.p)?.tales[t.kind]?.bad), Number(t.p !== last), t.w];
    const best = [...lines].sort((a, b) => { const [x, y] = [rank(a), rank(b)]; return x.map((n, i) => y[i]! - n).find((n) => n !== 0) ?? 0; })[0];
    if (best) {
      used.add(`${best.t.p}.${best.t.kind}`);
      last = best.t.p;
    }
    return best;
  });
}
