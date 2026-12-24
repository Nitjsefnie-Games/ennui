import type { Lived, Tick } from '../../core/types.ts';
import { SPAN } from './hour.ts';

/** How an evening goes by before somebody who has not seen one: from one card that does something to the next, and then on to its end. */

/** One card does something. */
export interface Act {
  at: Tick;
  h: number;
}
/** Where the evening has got to, which card is at it, and whether it has done its part yet. */
export interface Moment {
  t: Tick;
  h: number;
  done: boolean;
}

/** After so many somebody has seen how it goes. */
const ENOUGH = 8;
/** Milliseconds from one to the next, before and after a card has done its part, and to the end. */
const [WAY, BEFORE, AFTER, REST] = [450, 350, 600, 1600];
const EACH = WAY + BEFORE + AFTER;

export const actsOf = (night: Lived): Act[] => night.calls.filter((c, i, all) => c.did.length > 0 && c.at > night.from && all.findIndex((x) => x.at === c.at && x.did.length > 0) === i).map((c) => ({ at: c.at - night.from, h: c.h }));

/** The first of each card, however late that comes, and of the others those that come first. */
const shown = (acts: readonly Act[]): Act[] => {
  const isFirst = (a: Act) => acts.find((x) => x.h === a.h) === a;
  return [...acts.filter(isFirst), ...acts.filter((a) => !isFirst(a))].slice(0, ENOUGH).sort((a, b) => a.at - b.at);
};

/** Where it is after so many milliseconds, and nothing once it is over. With `jumps` nothing moves: it goes from card to card at once, and is over after the last. */
export function momentOf(acts: readonly Act[], ms: number, jumps: boolean): Moment | undefined {
  const all = shown(acts);
  const i = Math.floor(ms / EACH);
  const [act, before] = [all[i], all[i - 1]?.at ?? 0];
  const into = ms - i * EACH;
  if (act) return into < WAY && !jumps ? { t: before + ((act.at - before) * into) / WAY, h: 0, done: true } : { t: act.at, h: act.h, done: into >= WAY + BEFORE };
  const rest = (ms - all.length * EACH) / REST;
  const last = all.at(-1)?.at ?? 0;
  return jumps || rest >= 1 ? undefined : { t: last + (SPAN - last) * rest, h: 0, done: true };
}
