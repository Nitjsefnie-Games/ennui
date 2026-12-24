import type { Game } from '../core/game.ts';
import type { Life } from '../core/types.ts';
import { nightsThere, staysIn } from '../twists/tasks.ts';
import { h } from './dom.ts';

const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'] as const;
const spelt = (n: number): string => COUNT[n] ?? String(n);

/** That there are more nights than those that were had, and not what they are: a row of nails by the door, with something on some of them. What hangs there can be read again. */
export function nails(game: Game, life: Life): HTMLElement {
  const { all, had } = nightsThere(life, game.pastimes);
  const left = [...game.pastimes.values()].flatMap((p) => staysIn(life, game.pastimes, p.id));
  const say = had === 0 ? `By the door there are ${all} nails in the wall, in a row, and nothing hangs on them yet. Somebody down there must have thought of something.`
    : had < all ? `By the door there are ${all} nails in the wall, and something hangs on ${spelt(had)} of them, one for each night that they have had. Nobody says what the others are for.`
    : `By the door there are ${all} nails in the wall, and something hangs on each of them. Somebody has been seen down there with a hammer.`;
  return h('section', { class: 'nails' },
    h('div', { class: 'row-of-them', 'aria-hidden': 'true' }, ...Array.from({ length: all }, (_, i) => h('i', { class: i < had && 'hangs' }))),
    h('p', {}, say),
    left.length > 0 && h('details', { class: 'by-place' }, h('summary', {}, 'What there is of them'), ...left.map((x) => h('p', {}, x))));
}
