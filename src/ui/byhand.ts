import type { Game } from '../core/game.ts';
import { points, sayChanges, sayChangesShort } from './again.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import { sayLasts } from './odds.ts';
import type { Session } from './session.ts';
import { listed } from './words.ts';
import { sayHow, type Arrangement, type Book } from './worth.ts';

/** What most nights would be without something that a hand had arranged, the number first: whatever a single one was, a hand is not praised for luck either. `at` names the place, where it is one of several. */
export function sayMostly(game: Game, { p, worth: { better, odds }, over }: Pick<Arrangement, 'p' | 'worth' | 'over'>, at = ''): string {
  const say = (much: string, more = '') => (at ? `In the ${at}: ${much} without that${more}` : `Without that: ${much}${more}`);
  if (!odds || odds.torn) return `${say('it goes either way')}.`;
  if (odds.better === 0) return `${say('the same', at ? ', on most nights' : ' on most nights')}${better === 0 && over ? ', and by the morning it was not like that any more' : ''}.`;
  return `${say(`${odds.better > 0 ? 'better' : 'worse'} by about ${points(odds.by)}`, `${at ? ', on' : ' on'} most nights`)}${sayChangesShort(game, odds.changes, odds.better, odds.changes[0]?.p, p)}.`;
}
/** What the last night would have been, in what, and whether that was luck. */
export function sayThatNight(game: Game, { p, worth }: Pick<Arrangement, 'p' | 'worth'>): string {
  const { changes, better, odds } = worth;
  return [`The last one: ${sayHow(game, { when: { p, key: '' }, dos: [] }, worth)}.`, changes.length > 1 && sayChanges(game, changes, better, p), odds && sayLasts(worth, odds)].filter(Boolean).join(' ');
}

/** What the player's own hands had arranged when they left, and what nights are without it. What they did is known at once, and what came of it a moment later. */
export function ownHands(game: Game, { left, stood }: Pick<Session, 'left' | 'stood'>): { el: HTMLElement; tell(book: Pick<Book, 'hands'>): void } | undefined {
  const all = Object.entries(stood).map(([p, was]) => ({ p, name: game.pastimes.get(p)!.name, say: game.pastimes.get(p)!.stands!.say(left!.pastimes[p]!.s, was) }));
  if (all.length === 0) return undefined;
  const each = h('ul', {});
  const line = lateFold('You go through a few nights without that.', 'by-hand', each);
  const did = listed(all.map((x) => (all.length > 1 ? `in the ${x.name} ${x.say}` : x.say)));
  let told = false;
  return {
    el: h('section', { class: 'morning' }, h('p', {}, `With your own hands you ${did}.`), line.el),
    tell({ hands }) {
      if (!hands || told) return;
      told = true;
      const [top] = hands as [Arrangement, ...Arrangement[]];
      const say = (x: Arrangement) => sayMostly(game, x, hands.length > 1 ? game.pastimes.get(x.p)!.name : '');
      // The line may be cut off, so all of it stands behind it once more.
      each.replaceChildren(...hands.map((x) => h('li', {}, `${say(x)} ${sayThatNight(game, x)}`)));
      line.tell(say(top));
    },
  };
}
