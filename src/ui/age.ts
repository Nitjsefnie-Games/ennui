import type { Game } from '../core/game.ts';
import type { Habit, Life, Tick } from '../core/types.ts';
import { nameIn, sayTime } from './words.ts';

/**
 * What the number of a habit hangs on, and whether it is still of now. Time by itself hardly moves one: over half an hour of an evening they go up and down by less than chance. What moves them is what else is awake in the same places (without the one that strikes
 * the match the one that trims the wick is worth nothing), and how many people there are. A village without bread or wood has the same numbers as before, since a night is years.
 * shortcut: a habit of another place moves a number by up to 12, mostly by no more than chance, and that does not make it old; go by all habits once somebody is misled by it.
 */

/** What a number was asked of: when that evening began, what else was awake in the places of the habit, and how many there were there. It is kept with the number, so that a page that is opened again knows it as well. */
export interface Asking {
  at: Tick;
  beside: string;
  heads: Readonly<Record<string, number>>;
}
/** Why a number is not of now, in a sentence. One that is `over` is asked again wherever it is, and any other once somebody sees it. */
export interface Age {
  say: string;
  over?: true;
}
/** For so many seconds an evening is taken for the same one, whatever a hand does in it. */
export const SAME = 1800;

/** Its places and its cards in a few letters. All habits are held against each other each time that one of them has done something, so that is worked out once for each. */
const prints = new WeakMap<Pick<Habit, 'when' | 'ifs' | 'dos'>, { places: ReadonlySet<string>; cards: string }>();
const printOf = (x: Pick<Habit, 'when' | 'ifs' | 'dos'>) => prints.get(x) ?? prints.set(x, { places: new Set([x.when.p, ...x.dos.map((d) => d.p)]), cards: short(cardsOf(x)) }).get(x)!;
const cardsOf = ({ when, ifs, dos }: Pick<Habit, 'when' | 'ifs' | 'dos'>): string => JSON.stringify([when, ifs, dos]);
/** Those that are awake in the places of this one, in their order: whoever is asked first leaves the others nothing to do. */
const besides = (habits: readonly Habit[], x: Habit): Habit[] => { const mine = printOf(x).places; return habits.filter((y) => y.on && y.id !== x.id && [...printOf(y).places].some((p) => mine.has(p))); };
/** A long text in a few letters: it is only asked whether two are the same. */
function short(text: string): string {
  let [a, b] = [0x811c9dc5, 0x1000193];
  for (let i = 0; i < text.length; i++) { a = Math.imul(a ^ text.charCodeAt(i), 0x01000193); b = Math.imul(b + text.charCodeAt(i), 0x5bd1e995) ^ (b >>> 15); }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
}
const lists = new WeakMap<readonly Habit[], string>();
/** What stands beside each of the habits of a list, for the few lists that are asked about in turn: one that has only done something makes no other list. */
const known = new Map<string, Map<string, string>>();
const KEPT = 8;
function besideOf(habits: readonly Habit[], x: Habit): string {
  const list = lists.get(habits) ?? lists.set(habits, habits.filter((y) => y.on).map((y) => `${y.id} ${printOf(y).cards}`).join()).get(habits)!;
  const all = known.get(list) ?? new Map<string, string>();
  known.delete(list);
  known.set(list, all);
  if (known.size > KEPT) known.delete(known.keys().next().value!);
  const key = `${x.id} ${[...printOf(x).places].join()}`;
  if (!all.has(key)) all.set(key, short(besides(habits, x).map((y) => `${y.id} ${printOf(y).cards}`).join()));
  return all.get(key)!;
}

const counted = new WeakMap<object, readonly (readonly [string, number])[]>();
/** How many there are in these places of whatever is counted there, by `pastime.part`. */
export const headsAt = (game: Pick<Game, 'pastimes'>, life: Life, places: Iterable<string>): Record<string, number> =>
  Object.fromEntries([...places].flatMap((p) => {
    const [fares, place] = [game.pastimes.get(p)?.fares, life.pastimes[p]];
    if (!fares?.counted || !place) return [];
    const all = counted.get(place) ?? counted.set(place, (() => {
      const parts = fares.parts(place.s);
      return Object.entries(fares.counted!).map(([key, { each }]) => [`${p}.${key}`, Math.round((parts.find((x) => x.key === key)?.n ?? 0) / each)] as const);
    })()).get(place)!;
    return all;
  }));
/** So many more or fewer of them, and such a share of them, make a place another one. */
const [WONDER, SHARE] = [3, 0.25];
/** The first of these of which there are that many more or fewer by now: of which, how many there were, and how many there are. */
export const movedIn = (was: Readonly<Record<string, number>>, now: Readonly<Record<string, number>>): readonly [of: string, was: number, now: number] | undefined => {
  const of = Object.keys(was).find((x) => x in now && Math.abs(now[x]! - was[x]!) >= Math.max(WONDER, was[x]! * SHARE));
  return of === undefined ? undefined : [of, was[of]!, now[of]!];
};

export const askingOf = (game: Pick<Game, 'pastimes'>, eve: Life, habits: readonly Habit[], x: Habit): Asking => ({ at: eve.now, beside: besideOf(habits, x), heads: headsAt(game, eve, printOf(x).places) });

/** What has become of those beside it, by the first that is another one: `was` are all habits that there were. */
function sayBeside(game: Game, life: Life, was: readonly Habit[] | undefined, habits: readonly Habit[], x: Habit): string {
  const [then, now] = [was ? besides(was, x) : [], besides(habits, x)];
  const isIn = (all: readonly Habit[], y: Habit) => all.some((z) => z.id === y.id);
  // One that was written for another place has other words, and has neither come nor gone.
  const stays = (y: Habit) => habits.some((z) => z.id === y.id && z.on) && !!was?.some((z) => z.id === y.id && z.on);
  const other = [...now, ...then.filter((y) => !isIn(now, y))].filter((y) => stays(y) && cardsOf(was!.find((z) => z.id === y.id)!) !== cardsOf(habits.find((z) => z.id === y.id)!));
  const [gone, more] = [then.filter((y) => !isIn(now, y) && !stays(y)), now.filter((y) => !isIn(then, y) && !stays(y))];
  const n = other.length + gone.length + more.length;
  const name = (y: Habit) => `“${nameIn(game, life, y)}”`;
  const others = n > 1 ? `, and ${n === 2 ? 'one more change' : `${n - 1} more changes`}` : '';
  if (!was || n === 0) return 'From before other habits were changed.';
  return `From before ${other[0] ? `${name(other[0])} had other words` : gone[0] ? `${name(gone[0])} ${habits.some((y) => y.id === gone[0]!.id) ? 'was laid to rest' : 'was gone'}` : `${name(more[0]!)} was ${isIn(was, more[0]!) ? 'awake' : 'there'}`}${others}.`;
}
/** Why the number that was asked of that is not of now, beside these `habits`: nothing where it is. `was` are all that there were then, where that is known, and `since` is when a place became another one for good. */
export function ageOf(game: Game, life: Life, habits: readonly Habit[], x: Habit, of: Asking | undefined, was?: readonly Habit[], since = -Infinity): Age | undefined {
  // Of a save from before that was kept nobody knows it.
  if (!of) return { say: 'From before this page was opened.' };
  const ago = `From ${sayTime(life.now - of.at)} ago`;
  if (life.now - of.at > SAME || of.at < since) return { say: `${ago}.`, over: true };
  if (of.beside !== besideOf(habits, x)) return { say: sayBeside(game, life, was, habits, x) };
  const moved = movedIn(of.heads, headsAt(game, life, printOf(x).places));
  if (!moved) return undefined;
  const [p, key] = moved[0].split('.') as [string, string];
  return { say: `${ago}, with ${moved[1]} ${game.pastimes.get(p)!.fares!.counted![key]!.many} and not ${moved[2]}.` };
}
