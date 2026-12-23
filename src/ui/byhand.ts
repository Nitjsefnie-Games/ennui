import type { Game } from '../core/game.ts';
import { points, sayChanges } from './again.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import { sayLasts } from './odds.ts';
import type { Session } from './session.ts';
import { listed } from './words.ts';
import { sayHow, type Arrangement, type Book } from './worth.ts';

/**
 * What most nights would be without something that a hand had arranged, and whether the last one was luck, in a line that is never cut on a phone. `at` names the place, where it is one of
 * several: then there is no room for luck.
 */
export function sayMostly({ worth: { better, p, odds } }: Pick<Arrangement, 'worth'>, at = ''): string {
  const without = at ? `${at} without it` : 'Without that';
  if (!odds || odds.torn) return `${without}: it goes either way.`;
  const how = odds.better === 0 ? 'mostly the same' : `mostly ${odds.better > 0 ? 'better' : 'worse'} by`;
  const by = odds.better === 0 ? '' : ` ${points(odds.by)}`;
  const was = p ? better : 0;
  if (!at && was !== 0 && was !== odds.better) return `${was < 0 ? 'Luck' : 'Bad luck'}: ${how}${by} without it.`;
  return `${without}: ${how}${by && !at ? ' about' : ''}${by}.`;
}
/** All that is behind that line: what most nights are better or worse in, and what the last one was. */
export function sayThatNight(game: Game, { p, worth, over }: Pick<Arrangement, 'p' | 'worth' | 'over'>): string {
  const { changes, better, odds } = worth;
  return [
    odds && sayChanges(game, odds.changes, odds.better, p), `The last one: ${sayHow(game, { when: { p, key: '' }, dos: [] }, worth)}.`, changes.length > 1 && sayChanges(game, changes, better, p), odds && sayLasts(worth, odds),
    better === 0 && over && 'It is not like that any more.',
  ].filter(Boolean).join(' ');
}

/** What the player's own hands had arranged when they left, and what nights are without it. What they did is known at once, and what came of it a moment later. */
export function ownHands(game: Game, { left, stood }: Pick<Session, 'left' | 'stood'>): { el: HTMLElement; tell(book: Pick<Book, 'hands'>): void } | undefined {
  const all = Object.entries(stood).map(([p, was]) => ({ p, name: game.pastimes.get(p)!.name, say: game.pastimes.get(p)!.stands!.say(left!.pastimes[p]!.s, was) }));
  if (all.length === 0) return undefined;
  const each = h('ul', {});
  const line = lateFold('You go through a few nights without that.', 'by-hand', each);
  // The place comes first where there are several: what a hand has done there may end in the name of a place itself.
  const did = all.length > 1 ? `, ${listed(all.map((x) => `in the ${x.name} you ${x.say}`))}` : ` you ${all[0]!.say}`;
  let told = false;
  return {
    el: h('section', { class: 'morning' }, h('p', {}, `With your own hands${did}.`), line.el),
    tell({ hands }) {
      if (!hands || told) return;
      told = true;
      const [top] = hands as [Arrangement, ...Arrangement[]];
      const say = (x: Arrangement) => sayMostly(x, hands.length > 1 ? game.pastimes.get(x.p)!.name : '');
      each.replaceChildren(...hands.map((x) => h('li', {}, `${say(x)} ${sayThatNight(game, x)}`)));
      line.tell(say(top));
    },
  };
}
