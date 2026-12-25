import type { Beside } from '../../core/types.ts';
import { changesOf, readingOf, wallWith } from './deal.ts';
import { does, effect, holds, live } from './hour.ts';
import type { Understudy } from './rules.ts';

/**
 * Whoever lives next door has had a book about the player for weeks. While the player's own cards hang there they watch, with a pencil, and what the pencil does says how near a change comes to
 * something that would do it tonight and get past the book: it draws something else, it stops where it is the right card, and it is on the paper where it is the right thing on that card as well.
 * Whether it is also the right number nobody can tell from it.
 */
export type Pencil = 'waits' | 'draws' | 'stops' | 'writes';

export function pencilOf(s: Pick<Understudy, 'wall' | 'book' | 'open' | 'none' | 'tonight'>, beside: Beside, tries: readonly { id: number; key: string }[], open: number): Pencil {
  const mine = tries.find((x) => x.id === open);
  if (!mine) return 'waits';
  if (s.none) return 'draws';
  const card = s.wall.find((c) => c.id === open)!;
  const same = s.open.flatMap((a) => changesOf(a.id, a.key)).filter((c) => c.id === open);
  if (same.some((c) => readingOf(c.key, card) === readingOf(mine.key, card)) || gets(s, beside, tries)) return 'writes';
  return same.length > 0 ? 'stops' : 'draws';
}
/** Whether it would do as it is: not every way to do it was looked for beforehand. */
function gets({ wall, book, tonight }: Pick<Understudy, 'wall' | 'book' | 'tonight'>, beside: Beside, tries: readonly { id: number; key: string }[]): boolean {
  const [night, ...rest] = [tonight!, ...book].map((e) => {
    const on = tries.reduce<typeof wall | undefined>((w, x) => w && wallWith(beside, e, w, x.id, x.key), wall);
    return on && { was: live(beside, e, wall), is: live(beside, e, wall, on) };
  });
  return !!night && does(tonight!.goal, effect(night.was, night.is)) && rest.every((x) => !!x && holds(x.was, x.is));
}

const DRAWN = ['a cat', 'a house', 'a boat', 'your nose', 'a hen'];
export const sayPencil = (is: Pencil, card: number): string => ({
  waits: 'They have sharpened the pencil.', draws: `They are drawing ${DRAWN[card % DRAWN.length]}.`, stops: 'The pencil has stopped.', writes: 'The pencil is on the paper.',
})[is];
