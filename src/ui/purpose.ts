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
  /** It is clearly more on each of the nights, or clearly less on each. */
  differs: boolean;
  /** It is more on each of them, or less on each, however little that is. */
  steady: boolean;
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
    const steady = times.every(([a, b]) => b > a) || times.every(([a, b]) => b < a);
    return { ...x, was, now, differs: much > 0, steady, never: times.every(([a, b]) => a + b === 0) };
  });
  return all.find((x) => x.differs) ?? all[0];
}

/** What is counted, by its name: “Coughs passed on”, or in quotes what it waits for. */
export const nameSubject = (game: Pick<Game, 'pastimes'>, life: Life | undefined, { of, shows }: Subject): string =>
  (shows ? capital(game.pastimes.get(of.p)!.tales[shows[0]!]!.many!) : `“${capital(sayWord(game, 'signals', of, life) ?? 'something')}”`);
/** Tales are counted, and what only comes up does so a number of times. */
const often = ({ shows }: Subject, n: number): string => (shows ? (n === 0 ? 'none' : String(n)) : n === 0 ? 'never' : n === 1 ? 'once' : `${n} times`);
/** Several of these numbers in a row, each with what it is of. The first that is one says that it is of a night. */
const listOf = (x: Subject, all: readonly (readonly [n: number, of: string])[]): string => {
  const first = all.findIndex(([n]) => n > 0);
  return all.map(([n, of], i) => `${i > 0 && i === all.length - 1 ? 'and ' : ''}${often(x, n)}${i === first ? ' a night' : ''} ${of}`).join(', ');
};
/** By such a share what only comes up differs. */
const CLEAR = 0.25;
/** “Coughs passed on: 2 a night with it, and 29 without it.” `had` holds the same nights against those with the habit as the player has it now, where that is another way than the one it is about. */
export function sayPurpose(game: Pick<Game, 'pastimes'>, life: Life, x: Purpose, had?: Purpose): string {
  const [name, { was, now, differs, steady, never, shows }] = [nameSubject(game, life, x), x];
  // A few more or less than they had is what nights are like.
  const mine = had?.differs && had.of.p === x.of.p && had.of.key === x.of.key ? had.was : undefined;
  // Both numbers are said wherever there are two. What they are worth is for whoever reads them to say, but not that some nights go the other way.
  const worth = differs || was === now || steady ? '.' : ', but not on every night.';
  if (mine !== undefined) return `${name}: ${was === now ? `${listOf(x, [[mine, 'as you had it'], [now, 'like this']])}, which is no other than without it` : listOf(x, [[now, 'like this'], [mine, 'as you had it'], [was, 'without it']])}${worth}`;
  if (never) return shows ? `${name}: none, with it or without it.` : `${name} came up on none of these nights.`;
  const uncounted = 'what comes of that is not counted';
  // Of what only comes up a few more or less are not worth two numbers: it is said how often it does with the habit.
  if (was !== now && (differs || shows || Math.abs(was - now) > Math.max(was, now) * CLEAR)) return `${name}: ${listOf(x, [[now, 'with it'], [was, 'without it']])}${worth}${differs || shows ? '' : ` ${capital(uncounted)}.`}`;
  if (shows) return `${name}: ${now === 0 ? 'hardly any' : `${now} a night`}, with it or without it.`;
  return `${name}, ${now === 0 ? 'hardly ever' : now === 1 ? 'once a night' : `${now} times a night`}: ${uncounted}.`;
}
/** Whether there is less with the habit of something that goes wrong. Of what only comes up nobody can say whether less of it is any better. */
export const eases = (game: Pick<Game, 'pastimes'>, { of, shows, was, now, differs }: Purpose): boolean => differs && now < was && !!shows?.every((key) => game.pastimes.get(of.p)!.tales[key]!.bad);
/** Whether what it is for goes better with the habit (1) or worse (-1): 0 where some nights go the other way, or nobody has said which way is the better one. */
export function helps(game: Pick<Game, 'pastimes'>, { of, shows = [], was, now, steady }: Purpose): -1 | 0 | 1 {
  const { tales, fares } = game.pastimes.get(of.p)!;
  const ways = new Set(shows.map((key) => { const dear = fares?.dear?.find((x) => 'tale' in x && x.tale === key); return tales[key]!.bad || (dear && 'bad' in dear) ? -1 : dear ? 1 : 0; }));
  const [way = 0] = ways;
  return !steady || was === now || ways.size > 1 || way === 0 ? 0 : now > was === way > 0 ? 1 : -1;
}
/** The same of one night: how often it was so on the second of two, and on the first, each with what that night is called. */
export const sayPurposeOnce = (game: Pick<Game, 'pastimes'>, life: Life, x: Subject, was: Counted, now: Counted, called: readonly [string, string]): string => `${nameSubject(game, life, x)}: ${sayTimes(x, was, now, called)}`;
function sayTimes(x: Subject, was: Counted, now: Counted, [then, otherwise]: readonly [string, string]): string {
  const [a, b] = [timesOf(x, was), timesOf(x, now)];
  return a === b ? `${often(x, b)}, ${then} and ${otherwise}.` : `${often(x, b)} ${then}, and ${often(x, a)} ${otherwise}.`;
}
/** What the last night is held against in the morning. */
const LAST = ['last night', 'if you had changed nothing'] as const;
/** What became of it last night, for whoever had changed something in the evening before, and with `worth` only where there is something to be read from it. */
export function sayPurposeLast(game: Pick<Game, 'pastimes'>, life: Life, x: Subject, undone: Counted, was: Counted, worth = false): string {
  const [a, b] = [timesOf(x, undone), timesOf(x, was)];
  // A few more or less of what only comes up say nothing.
  if (worth && !x.shows && Math.abs(a - b) <= Math.max(a, b) * CLEAR) return '';
  const said = a === b ? `${often(x, b)} ${LAST[0]}, as ${LAST[1]}.` : sayTimes(x, undone, was, LAST);
  return `${nameSubject(game, life, x)}: ${said}`;
}
