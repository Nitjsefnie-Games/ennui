import type { Night } from '../core/again.ts';
import { thisEvening, type Clearly } from '../core/evening.ts';
import { standsOut } from '../core/odds.ts';
import type { Game } from '../core/game.ts';
import type { Habit, Life, WhenCard } from '../core/types.ts';
import { capital, sayWord } from './words.ts';

/** What a habit was written for, by its cards, and what became of that: whatever is said of a habit begins with it, and with nothing else that has more to show for itself. */

/** What a night is counted by. */
export type Counted = Pick<Night, 'counts' | 'signals' | 'parts'>;
/** Something that can be counted of what a habit is for. */
export interface Subject {
  /** What it waits for, or what its deed is an answer to. */
  of: WhenCard;
  /** The tales that show how it went with that. */
  shows?: readonly string[];
  /** Or how many there are of something, by the part of `fares` that says so. Where there is neither, nobody knows how it went: how often it came up is no answer, since what is left as it is comes up again and again. */
  part?: string;
}
/** That subject on several nights: how often it was so on average without the habit, and with it. */
export interface Purpose extends Subject {
  was: number;
  now: number;
  /** It is clearly more on each of the nights, or clearly less on each. Whatever else the two numbers are apart by is chance, and is not told as a difference. */
  differs: boolean;
  /** It is more on each of them, or less on each, however little that is. */
  steady: boolean;
  /** It is more on some of them and less on others. */
  mixed?: true;
  /** It was not so on any of them. */
  never: boolean;
  /** Only the nights with it have been asked: how it is without it nobody knows, and nobody says. */
  half?: true;
}

const subject = (game: Pick<Game, 'pastimes'>, of: WhenCard): Subject => {
  const { shows, part } = game.pastimes.get(of.p)?.signals[of.key] ?? {};
  return { of, ...(shows && { shows }), ...(part !== undefined && { part }) };
};
/** Whether anything tells how it went. */
export const isCounted = ({ shows, part }: Subject): boolean => !!shows || part !== undefined;
/** What it is counted by, as `pastime.key`, so that nothing else that is said is said of the same. */
export const countedBy = ({ of, shows, part }: Subject): string[] => (part === undefined ? shows ?? [] : [part]).map((key) => `${of.p}.${key}`);
/**
 * What a habit is for, by nothing but its cards, so that it is the same whatever comes of it: first what its deeds are an answer to, and then what it waits for. One that chooses among things can be meant for anything, and says
 * nothing about that. The first of them is what is said of it.
 */
export const subjectsOf = (game: Pick<Game, 'pastimes'>, { when, dos }: Pick<Habit, 'when' | 'dos'>): Subject[] =>
  [...dos.flatMap(({ p, key }) => { const deed = game.pastimes.get(p)?.deeds[key]; return deed?.answers && !deed.slots ? [{ p, key: deed.answers }] : []; }), when]
    .filter((x, i, all) => all.findIndex((y) => y.p === x.p && y.key === x.key) === i).map((of) => subject(game, of));

/** Whether two of them are counted by the same, whatever each waits for. */
export const isSameCount = (a: Subject, b: Subject): boolean => isCounted(a) && countedBy(a).join() === countedBy(b).join();
/** How often it was so in a night, or how many there were on average. */
export function timesOf(game: Pick<Game, 'pastimes'>, { of: { p }, shows = [], part }: Subject, { counts, parts }: Counted): number {
  return part === undefined ? shows.reduce((n, key) => n + (counts[`${p}.${key}`] ?? 0), 0) : headsIn(game, p, part, parts);
}
/** Of a part that nobody can count that is how much of it there is, in hundredths of what a place can come to. */
const HUNDREDTH = 10;
/** How many there are of what a part counts, on average over a night. */
export function headsIn(game: Pick<Game, 'pastimes'>, p: string, part: string, parts: Counted['parts']): number {
  const all = parts[p]?.[part] ?? [];
  return all.reduce((sum, n) => sum + n, 0) / Math.max(1, all.length) / (game.pastimes.get(p)!.fares!.counted?.[part]?.each ?? HUNDREDTH);
}
/** So many more or fewer of them are worth a word: one alone comes and goes. */
const HEADS = 1.25;

/** What became of what it is for on these nights, each without it and with it. */
export function purposeOf(game: Pick<Game, 'pastimes'>, habit: Pick<Habit, 'when' | 'dos'>, nights: readonly (readonly [was: Counted, now: Counted])[]): Purpose | undefined {
  const [x] = subjectsOf(game, habit) as [Subject];
  if (nights.length === 0) return undefined;
  if (!isCounted(x)) return { ...x, was: 0, now: 0, differs: false, steady: false, never: nights.every((all) => all.every(({ signals }) => !signals[`${x.of.p}.${x.of.key}`])) };
  const times = nights.map(([a, b]) => [timesOf(game, x, a), timesOf(game, x, b)] as const);
  const { was, now, much } = standsOut(times);
  const every = (least: number) => times.every(([a, b]) => b - a > least) || times.every(([a, b]) => a - b > least);
  return { ...x, was, now, differs: x.part === undefined ? much > 0 : every(HEADS), steady: every(0), ...(times.some(([a, b]) => b > a) && times.some(([a, b]) => b < a) && { mixed: true as const }), never: times.every(([a, b]) => a + b === 0) };
}

/** What is counted, by its name: “Coughs passed on”, or in quotes what it waits for. */
export const nameSubject = (game: Pick<Game, 'pastimes'>, life: Life | undefined, { of, shows, part }: Subject): string =>
  (shows ? capital(game.pastimes.get(of.p)!.tales[shows[0]!]!.many!) : part !== undefined ? capital(game.pastimes.get(of.p)!.fares!.counted![part]!.many) : `“${capital(sayWord(game, 'signals', of, life) ?? 'something')}”`);
/** The same with its numbers, as an evening keeps it for the morning to answer. */
export const asClearly = (game: Pick<Game, 'pastimes'>, x: Purpose): Clearly => ({ say: nameSubject(game, undefined, x), of: countedBy(x), was: x.was, now: x.now, ...(x.part !== undefined && { there: true as const }) });
const often = (n: number): string => (n === 0 ? 'none' : String(n));
/** What happens does so in a night, and what is there is there. */
const each = ({ part }: Subject): string => (part === undefined ? ' a night' : '');
/** Several of these numbers in a row, each with what it is of. The first that is one says that it is of a night. */
export const listOf = (x: Subject, all: readonly (readonly [n: number, of: string])[]): string => {
  const first = all.findIndex(([n]) => n > 0);
  return all.map(([n, of], i) => `${i > 0 && i === all.length - 1 ? 'and ' : ''}${often(n)}${i === first ? each(x) : ''} ${of}`).join(', ');
};
/**
 * “Coughs passed on: 2 a night with it, and 29 without it.” `had` holds the same nights against those with the habit as the player has it now, where that is another way than the one it is about. Two numbers stand there only where they are
 * apart on every night: whoever reads two takes them for the answer. The one of the nights without it is the same whatever words are tried on it, and that of the nights with all habits the same beside each of them.
 * What happens to somebody who is there, and hardly ever at night, is said to be that: no night can speak for a habit against it.
 */
export function sayPurpose(game: Pick<Game, 'pastimes'>, life: Life, x: Purpose, had?: Purpose): string {
  const [name, { was, now, differs, never }] = [nameSubject(game, life, x), x];
  if (!isCounted(x)) return '';
  if (x.half) return never ? '' : `${name}: ${now === 0 ? 'hardly any' : `${now}${each(x)}`}.`;
  // A few more or less than they had is what nights are like.
  const mine = had?.differs && isSameCount(had, x) ? had.was : undefined;
  if (mine !== undefined) return `${name}: ${listOf(x, now === was ? [[was, 'like this or without it'], [mine, 'as you had it']] : [[now, 'like this'], [mine, 'as you had it'], ...(differs ? [[was, 'without it'] as const] : [])])}.`;
  if (isOfDays(life, x)) return `${name}: ${here(life, x)} this evening while you were here, and ${never ? 'none in a whole night' : now === 0 ? 'hardly any in a whole night' : `${now} in a whole night`} without you. Only an evening can tell whether it helps with that.`;
  if (never) return `${name}: none on nights like this one.`;
  if (differs) return `${name}: ${listOf(x, [[now, 'with it'], [was, 'without it']])}.`;
  return `${name}: ${now === 0 ? 'hardly any' : `${now}${each(x)}`}, with it or without it.`;
}
/** How often it was told since the last night with somebody there. */
const here = (life: Life, { of, shows = [] }: Subject): number => shows.reduce((n, key) => n + thisEvening(life, `${of.p}.${key}`), 0);
/** Whether it happens to somebody who is there, and hardly ever at night: more often in this one evening than in a whole night, whatever is done about it. */
export const isOfDays = (life: Life, x: Purpose): boolean => !!x.shows && !x.differs && !x.half && Math.max(x.was, x.now) <= RARE && here(life, x) > Math.max(x.was, x.now);
/** No more often than that is hardly ever in a night. */
const RARE = 1;
/** Whether there had better be more of what a tale tells of (1) or less (-1). */
export function wayOf(game: Pick<Game, 'pastimes'>, p: string, tale: string): -1 | 0 | 1 {
  const { tales, fares } = game.pastimes.get(p)!;
  const [{ bad, better }, dear] = [tales[tale]!, fares?.dear?.find((x) => 'tale' in x && x.tale === tale)];
  return bad || (dear && 'bad' in dear) || better === 'fewer' ? -1 : dear || better === 'more' ? 1 : 0;
}
/** Whether what it is for goes better with the habit (1) or worse (-1): 0 where that is only chance, or nobody has said which way is the better one. */
export function helps(game: Pick<Game, 'pastimes'>, { of, shows = [], part, was, now, differs }: Pick<Purpose, 'of' | 'shows' | 'part' | 'was' | 'now' | 'differs'>): -1 | 0 | 1 {
  // More of a part is always better: that is what makes it one.
  const ways = new Set(part !== undefined ? [1] : shows.map((key) => wayOf(game, of.p, key)));
  const [way = 0] = ways;
  return !differs || ways.size > 1 || way === 0 ? 0 : now > was === way > 0 ? 1 : -1;
}
/** Two things that go different ways, the one after the other. */
export const sayBut = (one: string, other: string): string => `${one} But ${other[0]!.toLowerCase()}${other.slice(1)}`.trim();
/** One number stands for two only where they are next to each other, or apart by no more than such a share: whoever has just read 29 without it is not told “26, with it or without it”. */
const NEAR = 0.05;
export const isApart = ({ was, now }: Pick<Purpose, 'was' | 'now'>): boolean => Math.abs(now - was) > Math.max(1, Math.max(now, was) * NEAR);
/** What it was written for, for whoever is told what came of it before anything else: also where that is no other thing on every night. Two numbers that are apart all the same are told, and that it may be chance. Nothing where nobody counts it, or nobody knows how it is without. */
export function sayFirst(game: Pick<Game, 'pastimes'>, life: Life, x: Purpose | undefined, had?: Purpose): string {
  if (!x || x.half) return '';
  if (!isCounted(x) || x.differs || had?.differs || isOfDays(life, x)) return sayPurpose(game, life, x, had);
  const [y, now, was] = had && isSameCount(had, x) && isApart(had) ? [had, 'like this', 'as you had it'] as const : [x, 'with it', 'without it'] as const;
  return isApart(y) ? `${nameSubject(game, life, x)}: ${listOf(x, [[y.now, now], [y.was, was]])}. That may be chance.` : sayPurpose(game, life, x, had);
}
/** Whether what it is for went better on the second of two nights (1) or worse (-1). */
export function wentOnce(game: Pick<Game, 'pastimes'>, x: Subject, was: Counted, now: Counted): -1 | 0 | 1 {
  const [a, b] = [was, now].map((night) => Math.round(timesOf(game, x, night))) as [number, number];
  return isCounted(x) ? helps(game, { ...x, was: a, now: b, differs: a !== b }) : 0;
}
/** The same of one night: how often it was so on the second of two, and on the first, each with what that night is called. */
export function sayPurposeOnce(game: Pick<Game, 'pastimes'>, life: Life, x: Subject, was: Counted, now: Counted, [then, otherwise]: readonly [string, string]): string {
  if (!isCounted(x)) return '';
  const [a, b] = [was, now].map((night) => often(Math.round(timesOf(game, x, night)))) as [string, string];
  return `${nameSubject(game, life, x)}: ${a === b ? `${b}, ${then} and ${otherwise}` : `${b} ${then}, and ${a} ${otherwise}`}.`;
}
/**
 * What became of it last night, beside how much of it most nights have without the habit called `name` (`worth`), which is the number that it has everywhere. Nothing is said where there is nothing to hold it
 * against. Where the one night went the other way that is said as well, or it would be taken for the opposite of what the habit is worth.
 */
export function sayPurposeLast(game: Pick<Game, 'pastimes'>, life: Life, x: Subject, night: Counted, name: string, worth?: Purpose): string {
  if (!isCounted(x) || !worth?.differs || !isSameCount(worth, x)) return '';
  const n = Math.round(timesOf(game, x, night));
  const against = n === worth.was ? ' This once it made no difference.' : Math.sign(worth.now - worth.was) !== Math.sign(n - worth.was) ? ' This once it was the other way round.' : '';
  return `${nameSubject(game, life, x)}: ${often(n)} last night, and ${worth.was === 0 ? 'none' : `${worth.was}${each(x)}`} without ${name}.${against}`;
}
