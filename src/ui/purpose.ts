import type { Night } from '../core/again.ts';
import { standsOut } from '../core/odds.ts';
import type { Game } from '../core/game.ts';
import type { Habit, Life, WhenCard } from '../core/types.ts';
import { capital, sayWord } from './words.ts';

/** What a habit was written for, by its cards, and what became of that: whatever is said of a habit begins with it, and with nothing else that has more to show for itself. */

/** What a night is counted by. */
export type Counted = Pick<Night, 'counts' | 'signals'>;
/** Something that can be counted of what a habit is for. */
export interface Subject {
  /** What it waits for, or what its deed is an answer to. */
  of: WhenCard;
  /** The tales that show how it went with that. Where there are none, how often it came up is all that anybody counts. */
  shows?: readonly string[];
}
/** That subject on several nights: how often it was so on average without the habit, and with it. */
export interface Purpose extends Subject {
  was: number;
  now: number;
  /** It is another number on each of the nights, and the same way on all of them. */
  differs: boolean;
  /** It was not so on any of them. */
  never: boolean;
}

const subject = (game: Pick<Game, 'pastimes'>, of: WhenCard): Subject => {
  const shows = game.pastimes.get(of.p)?.signals[of.key]?.shows;
  return { of, ...(shows && { shows }) };
};
/** What a habit is for: first what it waits for, and then what its deeds are an answer to. One that chooses among things can be meant for anything, and says nothing about that. */
export const subjectsOf = (game: Pick<Game, 'pastimes'>, { when, dos }: Pick<Habit, 'when' | 'dos'>): Subject[] =>
  [when, ...dos.flatMap(({ p, key }) => { const deed = game.pastimes.get(p)?.deeds[key]; return deed?.answers && !deed.slots && (deed.answers !== when.key || p !== when.p) ? [{ p, key: deed.answers }] : []; })].map((of) => subject(game, of));

export const timesOf = ({ of, shows }: Subject, { counts, signals }: Counted): number =>
  (shows ? shows.reduce((n, key) => n + (counts[`${of.p}.${key}`] ?? 0), 0) : signals[`${of.p}.${of.key}`] ?? 0);

/** What became of what it is for on these nights, each without it and with it. */
export function purposeOf(game: Pick<Game, 'pastimes'>, habit: Pick<Habit, 'when' | 'dos'>, nights: readonly (readonly [was: Counted, now: Counted])[]): Purpose | undefined {
  if (nights.length === 0) return undefined;
  const all = subjectsOf(game, habit).map((x): Purpose => {
    const times = nights.map(([a, b]) => [timesOf(x, a), timesOf(x, b)] as const);
    const { was, now, much } = standsOut(times);
    return { ...x, was, now, differs: much > 0, never: times.every(([a, b]) => a + b === 0) };
  });
  return all.find((x) => x.differs) ?? all[0];
}

/** What is counted, by its name: “Coughs passed on”, or in quotes what it waits for. */
export const nameSubject = (game: Pick<Game, 'pastimes'>, life: Life | undefined, { of, shows }: Subject): string =>
  (shows ? capital(game.pastimes.get(of.p)!.tales[shows[0]!]!.many!) : `“${capital(sayWord(game, 'signals', of, life) ?? 'something')}”`);
/** Tales are counted, and what only comes up does so a number of times. */
const often = ({ shows }: Subject, n: number, a = ' a night'): string => {
  if (n === 0) return `${shows ? 'none' : 'never'}${a === ' a night' ? '' : a}`;
  return `${shows ? n : n === 1 ? 'once' : `${n} times`}${a}`;
};
/** By such a share two ways to write a habit differ in what it is for. */
const CLEAR = 0.25;
/** “Coughs passed on: 2 a night, and 29 without it.” `had` is how often it is so as the player has the habit now, where that is another way than the one it is about. */
export function sayPurpose(game: Pick<Game, 'pastimes'>, life: Life, x: Purpose, had?: Purpose): string {
  const [name, { was, now, differs, never, shows }] = [nameSubject(game, life, x), x];
  if (never) return shows ? `${name}: none, with it or without it.` : `${name} came up on none of these nights.`;
  const about = Math.round((was + now) / 2);
  // A few more or less than they had is what nights are like.
  const mine = had && had.of.p === x.of.p && had.of.key === x.of.key && Math.abs(had.now - now) >= Math.max(1, Math.max(had.now, now) * CLEAR) ? had.now : undefined;
  if (differs) return `${name}: ${often(x, now)}, ${mine === undefined ? '' : `${often(x, mine, '')} as you had it, `}and ${often(x, was, '')} without it.`;
  // Somewhat more on one night and less on the next is no difference.
  const much = about === 0 ? 'hardly any' : `${was === now ? '' : 'about '}${about}`;
  return shows ? `${name}: ${about === 0 ? much : `${much} a night`}, with it or without it${mine === undefined ? '' : `, and ${often(x, mine, '')} as you had it`}.` : `${name}${about === 0 ? ' hardly ever comes up' : ` comes up ${about === 1 ? 'once' : `${much} times`} a night`}, with it or without it. No more is counted of that.`;
}
/** Whether there is less with the habit of something that goes wrong. Of what only comes up nobody can say whether less of it is any better. */
export const eases = (game: Pick<Game, 'pastimes'>, { of, shows, was, now, differs }: Purpose): boolean => differs && now < was && !!shows?.every((key) => game.pastimes.get(of.p)!.tales[key]!.bad);
/** The same of one night: how often it was so on the second of two, and on the first, each with what that night is called. */
export function sayPurposeOnce(game: Pick<Game, 'pastimes'>, life: Life, x: Subject, was: Counted, now: Counted, [then, otherwise]: readonly [string, string]): string {
  return `${nameSubject(game, life, x)}: ${sayTimes(x, was, now, ` ${then}`, otherwise)}`;
}
function sayTimes(x: Subject, was: Counted, now: Counted, then: string, otherwise: string): string {
  const [a, b] = [timesOf(x, was), timesOf(x, now)];
  return `${often(x, b, then)}, and ${a === b && b > 0 ? `as ${x.shows ? 'many' : 'often'}` : often(x, a, '')} ${otherwise}.`;
}
/** What the last night is held against in the morning. */
const UNDONE = 'if you had changed nothing';
/** What became of it last night, for whoever had changed something in the evening before, and with `short` where it has been named already. */
export function sayPurposeLast(game: Pick<Game, 'pastimes'>, life: Life, x: Subject, undone: Counted, was: Counted, short = false): string {
  return short ? `Last night: ${sayTimes(x, undone, was, '', UNDONE)}` : sayPurposeOnce(game, life, x, undone, was, ['last night', UNDONE]);
}
