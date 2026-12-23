import type { Game } from '../core/game.ts';
import { sayChanges } from './again.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import type { Session } from './session.ts';
import { listed } from './words.ts';
import { sayHow, type Book, type Arrangement } from './worth.ts';

/** What came of something that a hand had arranged, in the words that a habit gets. */
export function sayWithoutIt(game: Game, { p, worth, over }: Arrangement): string {
  return `${sayHow(game, { when: { p, key: '' }, dos: [] }, worth)}${worth.better === 0 && over ? ', and by the morning it was not like that any more' : ''}.`;
}

/** What the player's own hands had arranged when they left, and what the night would have been without it. What they did is known at once, and what came of it a moment later. */
export function ownHands(game: Game, { left, stood }: Pick<Session, 'left' | 'stood'>): { el: HTMLElement; tell(book: Pick<Book, 'hands'>): void } | undefined {
  const all = Object.entries(stood).map(([p, was]) => ({ p, name: game.pastimes.get(p)!.name, say: game.pastimes.get(p)!.stands!.say(left!.pastimes[p]!.s, was) }));
  if (all.length === 0) return undefined;
  const each = h('ul', {});
  const line = lateFold('You go through the night once more, without that.', 'by-hand', each);
  const did = listed(all.map((x) => (all.length > 1 ? `in the ${x.name} ${x.say}` : x.say)));
  let told = false;
  return {
    el: h('section', { class: 'morning' }, h('p', {}, `With your own hands you ${did}.`), line.el),
    tell({ hands }) {
      if (!hands || told) return;
      told = true;
      const [top] = hands as [Arrangement, ...Arrangement[]];
      const say = (x: Arrangement) => `Without ${hands.length > 1 ? `what you did in the ${game.pastimes.get(x.p)!.name}` : 'that'}: ${sayWithoutIt(game, x)}`;
      // The line may be cut off, so all of it stands behind it once more, with what else was better or worse.
      const all = ({ worth, p }: Arrangement) => (worth.changes.length > 1 ? ` ${sayChanges(game, worth.changes, worth.better, p)}` : '');
      each.replaceChildren(...hands.map((x) => h('li', {}, say(x) + all(x))));
      line.tell(say(top), hands.length > 1 || all(top) !== '');
    },
  };
}
