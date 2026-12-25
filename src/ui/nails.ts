import type { Game } from '../core/game.ts';
import type { Life } from '../core/types.ts';
import { GIFTS, LEAVES, nightsThere, staysIn, tasksOf } from '../twists/tasks.ts';
import { h } from './dom.ts';

const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'] as const;
const spelt = (n: number): string => COUNT[n] ?? String(n);

/** Which nails are larger than the others, by their place in the row, and when it is the turn of the next: whoever builds habits wants to know that there is more to come, and what it is they see when it hangs there. */
export function largeNails(life: Life, all: number, had: number): { at: number[]; say: string } {
  const { gifts = [], hung = [] } = tasksOf(life) ?? {};
  // Whoever had had more nights before there was such a thing gets one with each that comes.
  const to: number[] = [];
  for (const x of GIFTS) if (!gifts.includes(x)) to.push(Math.max(LEAVES[x], (to.at(-1) ?? had) + 1));
  const at = [...hung, ...to].filter((n) => n <= all);
  const before = (to[0] ?? Infinity) - had - 1;
  if (had + before >= all) return { at, say: '' };
  return { at, say: ` ${spelt(at.length).replace(/^./, (x) => x.toUpperCase())} are larger than the others: what is left on those is something to write habits with. ${before === 0 ? 'The next one is such a nail.' : `The next of those comes after ${spelt(before)} other${before === 1 ? '' : 's'}.`}` };
}

/** That there are more nights than those that were had, and not what they are: a row of nails by the door, with something on some of them. What hangs there can be read again. */
export function nails(game: Game, life: Life): HTMLElement {
  const { all, had } = nightsThere(life, game.pastimes);
  const left = [...game.pastimes.values()].flatMap((p) => staysIn(life, game.pastimes, p.id));
  const large = largeNails(life, all, had);
  const say = had === 0 ? `${all} nails by the door, one for each night that they might have. Nothing hangs there yet.`
    : had < all ? `${all} nails by the door, one for each night that they might have. Something hangs on ${spelt(had)}.`
    : `By the door there are ${all} nails in the wall, and something hangs on each of them. Somebody has been seen down there with a hammer.`;
  return h('section', { class: 'nails' },
    h('div', { class: 'row-of-them', 'aria-hidden': 'true' }, ...Array.from({ length: all }, (_, i) => h('i', { class: [i < had && 'hangs', large.at.includes(i + 1) && 'large-one'].filter(Boolean).join(' ') }))),
    h('p', {}, say + large.say),
    left.length > 0 && h('details', { class: 'by-place' }, h('summary', {}, 'What there is of them'), ...left.map((x) => h('p', {}, x))));
}
