import type { Game } from '../core/game.ts';
import { points, sayFor } from './again.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import type { Session } from './session.ts';
import { capital, listed } from './words.ts';
import { type Arrangement, type Book } from './worth.ts';

/** What most nights are for something that a hand had arranged, in a line that is never cut on a phone. `at` names the place, where it is one of several. */
export function sayMostly({ worth: { odds } }: Pick<Arrangement, 'worth'>, at = ''): string {
  const for_ = at ? `${at}: ` : 'For that ';
  if (!odds || odds.torn) return `${for_}some nights are better, and some worse.`;
  return odds.better === 0 ? `${for_}most nights are the same.` : `${for_}most nights are ${odds.better > 0 ? 'better' : 'worse'} by ${points(odds.by)}.`;
}
/** All that is behind that line: what most nights are better or worse in for it, and how the last one went. */
export function sayThatNight(game: Game, { p, worth, over }: Pick<Arrangement, 'p' | 'worth' | 'over'>): string {
  const { better, odds } = worth;
  return [
    odds && capital(sayFor(game, odds.changes, odds.better, p, 2).join(', ')).replace(/(.)$/, '$1.'), better === 0 ? 'The last one went the same without it.' : `The last one went ${better < 0 ? 'better' : 'worse'} for it.`,
    better === 0 && over && 'It is not like that any more.',
  ].filter(Boolean).join(' ');
}

/** What the player's own hands had arranged when they left, and what nights are without it. What they did is known at once, and what came of it a moment later. */
export function ownHands(game: Game, { left, stood }: Pick<Session, 'left' | 'stood'>): { el: HTMLElement; tell(book: Pick<Book, 'hands'>): void } | undefined {
  const all = Object.entries(stood).map(([p, was]) => ({ p, name: game.pastimes.get(p)!.name, say: game.pastimes.get(p)!.stands!.say(left!.pastimes[p]!.s, was) }));
  if (all.length === 0) return undefined;
  const each = h('ul', {});
  const line = lateFold('The page goes through a few nights without that.', 'by-hand', each);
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
