import { again, type Night } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { withChances } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { nightsOf } from './again.ts';
import { isDoing } from './doer.ts';
import { spared, type Suspect } from './ebb.ts';
import type { Outcome } from './foremost.ts';
import type { Session } from './session.ts';
import { times, type Book } from './worth.ts';

/** Whether what went wrong in a night was the doing of the habit that did it last, of something that the player has won or chosen, or of neither. The night is lived again without each, and nobody is blamed without whom it would have been as bad. */
export interface Proof {
  /** The one without which there would have been least of it. */
  by?: Suspect;
  /** How often it was, and how often it would have been without that one, or without the habit that was there. */
  was: number;
  without: number;
  /** There would have been less of it that night without the habit that was there, and on other nights that is not so. */
  once?: true;
}

/** On so many nights with other chances it has to be so as well. */
const OTHERS = 3;

/** Lives the night without each thing that was won or chosen, and without each of these habits. */
export function* proofOf(game: Game, session: Pick<Session, 'left' | 'night'>, book: Book, { p, kinds }: Pick<Outcome, 'p' | 'kinds'>, habits: readonly Habit[]): Generator<void, Proof> {
  const key = JSON.stringify([p, kinds, habits.map((x) => x.id)]);
  const known = (book.proofs ??= new Map()).get(key);
  if (known) return known;
  const [left, to] = [session.left!, session.night()!.to];
  const often = ({ counts }: Pick<Night, 'counts'>) => kinds.reduce((n, x) => n + (counts[x] ?? 0), 0);
  const was = often(book.was!);
  const asItIs: number[] = [];
  function* live(life: Life): Generator<void, number> {
    const nights = again(game, life, life.habits, to);
    let next = nights.next();
    for (; !next.done; next = nights.next()) yield;
    return often(next.value);
  }
  const chosen = left.pastimes[p] ? game.pastimes.get(p)!.chosen?.(left.pastimes[p].s) ?? [] : [];
  let [most, last, once]: [Proof | undefined, number, boolean] = [undefined, was, false];
  for (const x of [...chosen.map((c): Suspect => ({ c })), ...habits.map((h): Suspect => ({ h }))]) {
    const life = spared(left, p, [x]);
    // Of a habit the night is known already where anybody has asked what it would be without it.
    const n = x.h ? often((yield* nightsOf(game, left, to, [life.habits], book.was))[0]!) : yield* live(life);
    if (x.h) last = n;
    if (!isDoing(was, n) || (most && most.without <= n)) continue;
    // What happens once in a night may not happen at all in another, with or without.
    let [so, less] = [true, false];
    for (let i = 1; i <= OTHERS && so; i++) {
      const [a, b] = [(asItIs[i] ??= yield* live(withChances(left, i))), yield* live(withChances(life, i))];
      [so, less] = [b <= a, less || b < a];
    }
    if (so && less) most = { by: x, was, without: n };
    else if (x.h) once = true;
  }
  const found = most ?? { was, without: last, ...(once && { once: true as const }) };
  book.proofs.set(key, found);
  return found;
}

const often = (n: number): string => (n === 0 ? 'none of it' : times(n));
/** `name` is the one that is behind it, or the habit that was there last: “the wheelbarrow over your table”. */
export function sayProven(name: string, { by, was, without, once }: Proof): string {
  if (by) return `${by.c ? `That comes of ${name}` : `${name} did that`}: ${often(without)} without it, and not ${was}.`;
  if (once) return `${name} was there. That night there would have been ${without === 0 ? 'none' : without} without it, and not ${was}, but on other nights that is not so.`;
  return `${name} was there, and is not to blame: ${without > was && isDoing(without, was) ? `${times(without)} without it, and not ${was}` : 'it is much the same without it'}.`;
}
