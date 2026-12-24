import type { Night } from '../core/again.ts';
import { changed, undo, undoAll, type How } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import { withChances } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { nightsOf } from './again.ts';
import { isDoing } from './doer.ts';
import { spared, type Suspect } from './ebb.ts';
import type { Outcome } from './foremost.ts';
import { liveOne } from './frames.ts';
import type { Session } from './session.ts';
import { times, type Book } from './worth.ts';

/** Whether what went wrong in a night was the doing of the habit that did it last, of something that the player has won or chosen, of what they had changed in the evening, or of none of that. The night is lived again without each, and nobody is blamed without whom it would have been as bad. */
export interface Proof {
  /** The one without which there would have been least of it. */
  by?: Suspect;
  /** It is what was done to that one in the evening, and it is held against the habit as it was before. */
  how?: How;
  /** So many changes of the evening are behind it together, and none of those that were asked about alone. */
  all?: number;
  /** How often it was, and how often it would have been without that one, or without the habit that was there. */
  was: number;
  without: number;
  /** There would have been less of it that night without the habit that was there, and on other nights that is not so. */
  once?: true;
}

/** On so many nights with other chances it has to be so as well. */
const OTHERS = 3;
/** So many of the changes of an evening are asked about one by one, those in the same place first. */
const CHANGES = 6;

/** Lives the night without each thing that was won or chosen, and without each of these habits. Where none of those is behind it, and habits were asked about, it is lived without what was changed in the evening. */
export function* proofOf(game: Game, session: Pick<Session, 'left' | 'night' | 'tried'>, book: Book, { p, kinds }: Pick<Outcome, 'p' | 'kinds'>, habits: readonly Habit[]): Generator<void, Proof> {
  const key = JSON.stringify([p, kinds, habits.map((x) => x.id)]);
  const known = (book.proofs ??= new Map()).get(key);
  if (known) return known;
  const [left, to] = [session.left!, session.night()!.to];
  const often = ({ counts }: Pick<Night, 'counts'>) => kinds.reduce((n, x) => n + (counts[x] ?? 0), 0);
  const was = often(book.was!);
  const asItIs: number[] = [];
  function* live(life: Life): Generator<void, number> {
    return often(yield* liveOne(game, livedWith(life.habits), { what: 'brief', life, habits: life.habits, seconds: to - life.now }));
  }
  /** Whether other nights say the same. What happens once in a night may not happen at all in another, with or without. */
  function* isSo(life: Life): Generator<void, boolean> {
    let less = false;
    for (let i = 1; i <= OTHERS; i++) {
      const [a, b] = [(asItIs[i] ??= yield* live(withChances(left, i))), yield* live(withChances(life, i))];
      if (b > a) return false;
      less ||= b < a;
    }
    return less;
  }
  /** What was changed in the evening: all of it first, and only where that makes a difference one after the other. */
  function* changes(): Generator<void, Proof | undefined> {
    const evening = session.tried ?? {};
    const all = changed(left.habits, evening);
    if (all.length === 0) return undefined;
    const without = function* (some: readonly Habit[]): Generator<void, number> { return often((yield* nightsOf(game, left, to, [some], book.was))[0]!); };
    const undone = undoAll(left.habits, evening);
    const n = yield* without(undone);
    if (!isDoing(was, n) || !(yield* isSo({ ...left, habits: [...undone] }))) return undefined;
    const as = (id: number): Habit => left.habits.find((x) => x.id === id) ?? { ...left.habits[0]!, ...evening[id]!.was!, id };
    const here = ({ id }: { id: number }) => Number(as(id).dos.some((d) => d.p === p));
    let one: Proof | undefined;
    for (const { id, how } of all.sort((a, b) => here(b) - here(a)).slice(0, CHANGES)) {
      const before = undo(left.habits, evening, id);
      const m = yield* without(before);
      if (isDoing(was, m) && !(one && one.without <= m) && (yield* isSo({ ...left, habits: [...before] }))) one = { by: { h: as(id) }, how, was, without: m };
    }
    return one ?? { all: all.length, was, without: n };
  }
  const chosen = left.pastimes[p] ? game.pastimes.get(p)!.chosen?.(left.pastimes[p].s) ?? [] : [];
  let [most, last, once]: [Proof | undefined, number, boolean] = [undefined, was, false];
  for (const x of [...chosen.map((c): Suspect => ({ c })), ...habits.map((h): Suspect => ({ h }))]) {
    const life = spared(left, p, [x]);
    // Of a habit the night is known already where anybody has asked what it would be without it.
    const n = x.h ? often((yield* nightsOf(game, left, to, [life.habits], book.was))[0]!) : yield* live(life);
    if (x.h) last = n;
    if (!isDoing(was, n) || (most && most.without <= n)) continue;
    if (yield* isSo(life)) most = { by: x, was, without: n };
    else if (x.h) once = true;
  }
  if (!most && !once && habits.length > 0) most = yield* changes();
  const found = most ?? { was, without: last, ...(once && { once: true as const }) };
  book.proofs.set(key, found);
  return found;
}

const often = (n: number): string => (n === 0 ? 'none of it' : times(n));
/** What it is held against, for each thing that can be done to a habit in an evening. */
const DONE: Record<How, (name: string, n: string) => string> = {
  new: (x, n) => `${x} is new, and did that: ${n} without it`, rewritten: (x, n) => `${x} does that since you rewrote it: ${n} as you had it`, instead: (x, n) => `${x} does that in the place of the old one: ${n} with that`,
  rest: (x, n) => `It comes of laying ${x} to rest: ${n} with it`, woken: (x, n) => `It comes of waking ${x}: ${n} without it`, forgotten: (x, n) => `It comes of forgetting ${x}: ${n} with it`, moved: (x, n) => `It comes of the other turn that ${x} has: ${n} as it was`,
};
/** `name` is the one that is behind it, or the habit that was there last: “the wheelbarrow over your table”. What it goes by stands before a name that is not to blame, or nobody would come to read it. */
export function sayProven(name: string, { by, how, all, was, without, once }: Proof): string {
  if (all) return `That comes of ${all === 2 ? 'both things' : `all ${all} things`} that you changed last evening, together: ${often(without)} without that, and not ${was}.`;
  if (by && how) return `${DONE[how](name, often(without))}, and not ${was}.`;
  if (by) return `${by.c ? `That comes of ${name}` : `${name} did that`}: ${often(without)} without it, and not ${was}.`;
  if (once) return `That night there would have been ${without === 0 ? 'none' : without}, and not ${was}, without ${name}. On other nights that is not so.`;
  return without > was && isDoing(without, was) ? `${times(without).replace(/^./, (x) => x.toUpperCase())}, and not ${was}, without ${name}.` : `Much the same without ${name}.`;
}
