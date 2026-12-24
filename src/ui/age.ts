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

const placesOf = ({ when, dos }: Pick<Habit, 'when' | 'dos'>): ReadonlySet<string> => new Set([when.p, ...dos.map((d) => d.p)]);
const cardsOf = ({ when, ifs, dos }: Pick<Habit, 'when' | 'ifs' | 'dos'>): string => JSON.stringify([when, ifs, dos]);
/** Those that are awake in the places of this one, in their order: whoever is asked first leaves the others nothing to do. */
const besides = (habits: readonly Habit[], x: Habit): Habit[] => { const mine = placesOf(x); return habits.filter((y) => y.on && y.id !== x.id && [...placesOf(y)].some((p) => mine.has(p))); };
/** A long text in a few letters: it is only asked whether two are the same. */
function short(text: string): string {
  let [a, b] = [0x811c9dc5, 0x1000193];
  for (let i = 0; i < text.length; i++) { a = Math.imul(a ^ text.charCodeAt(i), 0x01000193); b = Math.imul(b + text.charCodeAt(i), 0x5bd1e995) ^ (b >>> 15); }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
}
const known = new WeakMap<readonly Habit[], Map<number, string>>();
function besideOf(habits: readonly Habit[], x: Habit): string {
  const all = known.get(habits) ?? known.set(habits, new Map()).get(habits)!;
  if (!all.has(x.id)) all.set(x.id, short(besides(habits, x).map((y) => `${y.id} ${cardsOf(y)}`).join('\n')));
  return all.get(x.id)!;
}

/** How many there are in these places of whatever is counted there, by `pastime.part`. */
export const headsAt = (game: Pick<Game, 'pastimes'>, life: Life, places: Iterable<string>): Record<string, number> =>
  Object.fromEntries([...places].flatMap((p) => {
    const [fares, place] = [game.pastimes.get(p)?.fares, life.pastimes[p]];
    if (!fares?.counted || !place) return [];
    const parts = fares.parts(place.s);
    return Object.entries(fares.counted).map(([key, { each }]) => [`${p}.${key}`, Math.round((parts.find((x) => x.key === key)?.n ?? 0) / each)]);
  }));
/** So many more or fewer of them, and such a share of them, make a place another one. */
const [WONDER, SHARE] = [3, 0.25];
/** The first of these of which there are that many more or fewer by now: of which, how many there were, and how many there are. */
export const movedIn = (was: Readonly<Record<string, number>>, now: Readonly<Record<string, number>>): readonly [of: string, was: number, now: number] | undefined => {
  const of = Object.keys(was).find((x) => x in now && Math.abs(now[x]! - was[x]!) >= Math.max(WONDER, was[x]! * SHARE));
  return of === undefined ? undefined : [of, was[of]!, now[of]!];
};

export const askingOf = (game: Pick<Game, 'pastimes'>, eve: Life, habits: readonly Habit[], x: Habit): Asking => ({ at: eve.now, beside: besideOf(habits, x), heads: headsAt(game, eve, placesOf(x)) });

/** What has become of those beside it, by the first that is another one: `was` are all habits that there were. */
function sayBeside(game: Game, life: Life, was: readonly Habit[] | undefined, habits: readonly Habit[], x: Habit): string {
  const [then, now] = [was ? besides(was, x) : [], besides(habits, x)];
  const [other, gone, more] = [now.filter((y) => then.some((z) => z.id === y.id && cardsOf(z) !== cardsOf(y))), then.filter((y) => !now.some((z) => z.id === y.id)), now.filter((y) => !then.some((z) => z.id === y.id))];
  const n = other.length + gone.length + more.length;
  const name = (y: Habit) => `“${nameIn(game, life, y)}”`;
  const others = n > 1 ? `, and ${n === 2 ? 'one more change' : `${n - 1} more changes`}` : '';
  if (!was || n === 0) return 'From before other habits were changed.';
  return `From before ${other[0] ? `${name(other[0])} had other words` : gone[0] ? `${name(gone[0])} ${habits.some((y) => y.id === gone[0]!.id) ? 'was laid to rest' : 'was gone'}` : `${name(more[0]!)} was ${then.length > 0 && was.some((y) => y.id === more[0]!.id) ? 'awake' : 'there'}`}${others}.`;
}
/** Why the number that was asked of that is not of now, beside these `habits`: nothing where it is. `was` are all that there were then, where that is known, and `since` is when a place became another one for good. */
export function ageOf(game: Game, life: Life, habits: readonly Habit[], x: Habit, of: Asking | undefined, was?: readonly Habit[], since = -Infinity): Age | undefined {
  // Of a save from before that was kept nobody knows it.
  if (!of) return { say: 'From before this page was opened.' };
  const ago = `From ${sayTime(life.now - of.at)} ago`;
  if (life.now - of.at > SAME || of.at < since) return { say: `${ago}.`, over: true };
  if (of.beside !== besideOf(habits, x)) return { say: sayBeside(game, life, was, habits, x) };
  const moved = movedIn(of.heads, headsAt(game, life, placesOf(x)));
  if (!moved) return undefined;
  const [p, key] = moved[0].split('.') as [string, string];
  return { say: `${ago}, with ${moved[1]} ${game.pastimes.get(p)!.fares!.counted![key]!.many} and not ${moved[2]}.` };
}
