import { again } from '../core/again.ts';
import { changed } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { OTHERS, withChances } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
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
}

/** So many more or fewer are news in any case, or such a share of them. */
const [SOME, SHARE] = [3, 0.25];
const isNews = (n: number, than: number): boolean => Math.abs(n - than) >= Math.max(SOME, than * SHARE);
/** What was changed in the evening in that place, and was in force. */
export const mineAt = ({ left, tried }: Pick<Session, 'left' | 'tried'>, p: string): Habit[] =>
  changed(left!.habits, tried ?? {}).flatMap(({ id }) => left!.habits.filter((x) => x.id === id && x.on && x.dos.some((d) => d.p === p)));

/** Where somebody spent the evening, or has changed a habit, or there are clearly more of them than there were, or fewer. Known at once. */
export function headsOf({ pastimes }: Pick<Game, 'pastimes'>, session: Pick<Session, 'left' | 'life' | 'tried' | 'stayedAt'>): Heads | undefined {
  const { left, life, stayedAt } = session;
  return Object.keys(left!.pastimes).flatMap((p) => Object.entries(pastimes.get(p)?.fares?.counted ?? {}).flatMap(([part, { each, many }]) => {
    const [was, now] = [left!, life].map(({ pastimes: all }) => Math.round((pastimes.get(p)!.fares!.parts(all[p]!.s).find((x) => x.key === part)?.n ?? 0) / each)) as [number, number];
    return p === stayedAt || isNews(now, was) || mineAt(session, p).length > 0 ? [{ p, part, many, was, now }] : [];
  }))[0];
}
const count = (n: number) => (n === 0 ? 'none' : String(n));
/** After the name of the place: “Hamlet, people: 9 when you left, 12 now.” */
export const sayHeads = ({ many, was, now }: Pick<Heads, 'many' | 'was' | 'now'>): string => `, ${many}: ${count(was)} when you left, ${count(now)} now.`;
/** The most or the fewest that there were in between, where that is news, or else how far it went both ways. */
export function sayBetween({ was, now }: Pick<Heads, 'was' | 'now'>, all: readonly number[]): string {
  const [least, most, low, high] = [Math.min(...all), Math.max(...all), Math.min(was, now), Math.max(was, now)];
  const [up, down] = [most - high, low - least];
  if (up >= down && isNews(most, high)) return `${most} at the most.`;
  if (isNews(least, low)) return `${capital(count(least))} at the fewest.`;
  return least === most ? 'It was never otherwise.' : `Between ${count(Math.min(least, low))} and ${Math.max(most, high)} all the while.`;
}
const eachLook = (game: Pick<Game, 'pastimes'>, { p, part }: Pick<Heads, 'p' | 'part'>, { parts }: Pick<NonNullable<Book['was']>, 'parts'>): number[] => (parts[p]?.[part] ?? []).map((n) => Math.round(n / game.pastimes.get(p)!.fares!.counted![part]!.each));
export const between = (game: Pick<Game, 'pastimes'>, heads: Heads, { was }: Pick<Book, 'was'>): string => sayBetween(heads, eachLook(game, heads, was!));

/** So many of them on average a habit has to make a difference of. */
const LEAST = 0.5;
export interface Hand {
  h: Habit;
  /** How many more of them there were for it on average, or fewer. */
  by: number;
}
/** What is said where something was changed there, and no part of that can be told from chance. */
export const NOBODY = 'None of what you changed made that by itself.';
/** `how` is how many there were in between. */
export const sayHand = (how: string, name: string, { by }: Pick<Hand, 'by'>): string => `${how.slice(0, -1)}, and ${by > 0 ? 'fewer' : 'more'} without ${name}.`;
/**
 * Which of the habits that were changed in the evening did most for how many of them there are, or against it: held against that very night without it, and against others that begin like it. A village is never twice
 * the same, so only one of which all of them say the same is named.
 */
export function* handIn(game: Game, session: Session, { p, part }: Pick<Heads, 'p' | 'part'>, { was }: Pick<Book, 'was'>): Generator<void, Hand | undefined> {
  const [left, to] = [session.left!, session.night()!.to];
  const mean = (all: readonly number[] = []) => all.reduce((sum, n) => sum + n, 0) / Math.max(1, all.length) / game.pastimes.get(p)!.fares!.counted![part]!.each;
  const live = function* (life: Life, habits: readonly Habit[]): Generator<void, number> {
    const nights = again(game, life, habits, to);
    let next = nights.next();
    for (; !next.done; next = nights.next()) yield;
    return mean(next.value.parts[p]?.[part]);
  };
  let all = mineAt(session, p).map((h) => ({ h, by: [] as number[] }));
  for (let i = 0; i <= OTHERS && all.length > 0; i++) {
    const life = i === 0 ? left : withChances(left, i);
    const with_ = i === 0 ? mean(was!.parts[p]?.[part]) : yield* live(life, left.habits);
    for (const x of all) x.by.push(with_ - (yield* live(life, left.habits.filter((y) => y !== x.h))));
    all = all.filter(({ by }) => by.every((n) => n * by[0]! > 0));
  }
  return all.map(({ h, by }) => ({ h, by: by.reduce((sum, n) => sum + n, 0) / by.length })).filter(({ by }) => Math.abs(by) >= LEAST).sort((a, b) => Math.abs(b.by) - Math.abs(a.by))[0];
}
