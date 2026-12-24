import type { Night } from '../core/again.ts';
import { changed } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { OTHERS } from '../core/odds.ts';
import type { Habit } from '../core/types.ts';
import { nightsOf } from './again.ts';
import { liveOthers, nightAhead, nightsSoFar, tonight, type Eve } from './odds.ts';
import { headsIn } from './purpose.ts';
import type { Session } from './session.ts';
import { capital } from './words.ts';
import type { Book } from './worth.ts';

/** What became overnight of those of whom anybody can say how many there are: the morning begins with it, in plain numbers. */
export interface Heads {
  p: string;
  /** The part of `fares` that counts them, and what a lot of them are called. */
  part: string;
  many: string;
  was: number;
  now: number;
  /** It is what the player wanted most when they left. */
  wanted?: true;
}

/** So many more or fewer are news in any case, or such a share of them. */
const [SOME, SHARE] = [3, 0.25];
const isNews = (n: number, than: number): boolean => Math.abs(n - than) >= Math.max(SOME, than * SHARE);
/** What was changed in the evening in that place, and was in force. */
export const mineAt = ({ left, tried }: Pick<Session, 'left' | 'tried'>, p: string): Habit[] =>
  changed(left!.habits, tried ?? {}).flatMap(({ id }) => left!.habits.filter((x) => x.id === id && x.on && x.dos.some((d) => d.p === p)));

/** Where somebody spent the evening, or has changed a habit, or there are clearly more of them than there were, or fewer. Known at once. */
export function headsOf({ pastimes }: Pick<Game, 'pastimes'>, session: Pick<Session, 'left' | 'life' | 'tried' | 'stayedAt' | 'wished'>): Heads | undefined {
  const { left, life, stayedAt, wished } = session;
  const all = Object.keys(left!.pastimes).flatMap((p) => Object.entries(pastimes.get(p)?.fares?.counted ?? {}).flatMap(([part, { each, many }]) => {
    const [was, now] = [left!, life].map(({ pastimes: all }) => Math.round((pastimes.get(p)!.fares!.parts(all[p]!.s).find((x) => x.key === part)?.n ?? 0) / each)) as [number, number];
    const wanted = wished?.p === p && 'part' in wished && wished.part === part;
    return wanted || p === stayedAt || isNews(now, was) || mineAt(session, p).length > 0 ? [{ p, part, many, was, now, ...(wanted && { wanted: true as const }) }] : [];
  }));
  return all.find((x) => x.wanted) ?? all[0];
}
const count = (n: number) => (n === 0 ? 'none' : String(n));
/** After the name of the place: “Hamlet, people: 9 when you left, 12 now.” */
export const sayHeads = ({ many, was, now }: Pick<Heads, 'many' | 'was' | 'now'>): string => `, ${many}: ${count(was)} when you left, ${count(now)} now.`;
/** The most or the fewest that there were in between, where that is news, or else how far it went both ways. The night is looked at now and then, and the place itself may know of one more or one fewer, so nothing is said to be the utmost. */
export function sayBetween({ was, now }: Pick<Heads, 'was' | 'now'>, all: readonly number[]): string {
  const [least, most, low, high] = [Math.min(...all), Math.max(...all), Math.min(was, now), Math.max(was, now)];
  const [up, down] = [most - high, low - least];
  if (up >= down && isNews(most, high)) return `${most} for a while.`;
  if (isNews(least, low)) return `${capital(count(least))} for a while.`;
  return least === most ? 'It was never otherwise.' : `Between ${count(Math.min(least, low))} and ${Math.max(most, high)} all the while.`;
}
const eachLook = (game: Pick<Game, 'pastimes'>, { p, part }: Pick<Heads, 'p' | 'part'>, { parts }: Pick<NonNullable<Book['was']>, 'parts'>): number[] => (parts[p]?.[part] ?? []).map((n) => Math.round(n / game.pastimes.get(p)!.fares!.counted![part]!.each));
export const between = (game: Pick<Game, 'pastimes'>, heads: Heads, { was }: Pick<Book, 'was'>): string => sayBetween(heads, eachLook(game, heads, was!));

/** So many of them on average a habit has to make a difference of. */
const LEAST = 0.5;
export interface Hand {
  h: Habit;
  /** How many more of them there are for it on nights to come, on average, or fewer. */
  by: number;
}
/** What is said where something was changed there, and no part of that can be told from chance. */
export const NOBODY = 'None of what you changed made that by itself.';
/** The same of one that is named already: “More people for it on nights to come, by 3.” `many` is what a lot of them are called. */
export const sayHeadsFor = ({ by }: Pick<Hand, 'by'>, many: string): string => `${by > 0 ? 'More' : 'Fewer'} ${many} for it on nights to come, by ${Math.max(1, Math.round(Math.abs(by)))}.`;
/** `how` is how many there were in between. */
export const sayHand = (how: string, name: string, { by }: Pick<Hand, 'by'>): string => `${how.slice(0, -1)}, and ${by > 0 ? 'fewer' : 'more'} without ${name}.`;
/**
 * Which of the habits that were changed in the evening did most for how many of them there are, or against it: held against the nights by which every habit is judged, each without it, and then against that very night. A village is never twice
 * the same, so only one of which all of them say the same is named. `null` says that none of them is, and it is undefined where some have been changed since and nobody can be asked about those any more.
 */
export function* handIn(game: Game, session: Session, { p, part }: Pick<Heads, 'p' | 'part'>, book: Book): Generator<void, Hand | null | undefined> {
  if (book.hand !== undefined) return book.hand;
  const [left, to, life, seconds, { habits }] = [session.left!, session.night()!.to, tonight(game, session), nightAhead(session), session.life];
  const now: Eve = { life, habits };
  // One that has been written anew over the morning is another one on the nights to come.
  const mine = mineAt(session, p);
  let all = mine.filter((h) => habits.some((x) => x.id === h.id && x.on && x.made <= to)).map((h) => ({ h, by: [] as number[], without: { life, habits: habits.filter((x) => x.id !== h.id) } as Eve }));
  for (let n = 1; n <= OTHERS && all.length > 0; n++) {
    for (const x of all) {
      yield* liveOthers(game, seconds, [x.without, now], n);
      const [a, b] = nightsSoFar(seconds, x.without, now, n).at(-1)!;
      x.by.push(headsIn(game, p, part, b.parts) - headsIn(game, p, part, a.parts));
    }
    all = all.filter(({ by }) => by.every((n) => n * by[0]! > 0));
  }
  const [known, asked]: [Hand[], boolean] = [[], mine.length > 0 && mine.every((h) => habits.some((x) => x.id === h.id && x.on && x.made <= to))];
  for (const { h, by } of all) {
    const mean = by.reduce((sum, n) => sum + n, 0) / by.length;
    if (Math.abs(mean) < LEAST) continue;
    const [night] = (yield* nightsOf(game, left, to, [left.habits.filter((y) => y !== h)], book.was)) as [Night];
    if ((headsIn(game, p, part, book.was!.parts) - headsIn(game, p, part, night.parts)) * mean > 0) known.push({ h, by: mean });
  }
  const [most] = known.sort((a, b) => Math.abs(b.by) - Math.abs(a.by));
  if (!asked) return most;
  return (book.hand = most ?? null);
}
