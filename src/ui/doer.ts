import { gains, type Fare } from '../core/again.ts';
import { changed, type How } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { OTHERS, plainness, SURE, type Brief } from '../core/odds.ts';
import { placeOf } from '../core/habits.ts';
import type { Habit } from '../core/types.ts';
import { wasLent } from '../twists/tasks.ts';
import { isSeenTo } from './done.ts';
import type { Outcome } from './foremost.ts';
import { harmsIn } from './harm.ts';
import { askedOn, liveOthers, nightAhead, nightsSoFar, tonight, type Eve } from './odds.ts';
import type { Session } from './session.ts';
import type { Did } from './why.ts';
import { capital, sayTime } from './words.ts';
import { times, type Book } from './worth.ts';

/** Whose doing something was that no single deed has brought about: a barn is empty for all that took from it, and for all that wore out its field. */

/** Whether it is something wrong that can be helped at a place on its page which can lack what is behind it: then no one deed is to blame. Known at once. */
export const isShared = ({ pastimes }: Pick<Game, 'pastimes'>, { p, vain, kinds, lack }: Pick<Outcome, 'p' | 'vain' | 'kinds' | 'lack'>): boolean =>
  !!lack || vain === undefined && !!pastimes.get(p)?.fares?.lacks && kinds.some((kind) => { const { bad, help } = pastimes.get(p)!.tales[kind.slice(p.length + 1)] ?? {}; return !!bad && !!help; });

/** What the place lacked when it was told, by its name on the page: of several whatever it lacked then and seldom else. Nothing where it mostly lacked nothing. */
export function lackedAt({ was, lacked }: Pick<Book, 'was' | 'lacked'>, { p, kinds, lack }: Pick<Outcome, 'p' | 'kinds' | 'lack'>): string | undefined {
  if (lack) return lack;
  const told = was!.wrongs.filter((t) => kinds.includes(`${t.p}.${t.kind}`)).map((t) => lacked.find((x) => x.at >= t.at)?.all[p] ?? []);
  const often = (what: string) => told.filter((all) => all.includes(what)).length / told.length;
  const ever = (what: string) => lacked.filter((x) => x.all[p]?.includes(what)).length / lacked.length;
  return [...new Set(told.flat())].filter((x) => often(x) >= 0.5).sort((a, b) => often(b) - ever(b) - (often(a) - ever(a)))[0];
}

/** One that had a hand in it, as it was written that night, and what it took there. */
export interface Had {
  x: Habit;
  did: Did;
  /** What had been done to it in the evening before that night. */
  how?: How;
  /** What it took is what the place says that habits take from there. */
  moves?: true;
}
/** What is known of whose doing it was. */
export interface Doer {
  /** All that took anything there that night: first what had been changed in the evening, unless it hardly did, and then whoever did so oftenest. None where all that were there only brought something. */
  hands: readonly Had[];
  /** The one without which there is least of it on nights to come, and how often it is told in a night with that one and without. */
  h?: Habit;
  now: number;
  without: number;
  /** The most that it was on any of those nights. */
  high?: number;
  /** How far it has been looked for beyond those that were at it: among all habits, or only among some, where a page that was opened again knows what the others are worth and has not lived their nights. */
  asked?: 'all' | 'some';
}
/** So many of them are asked about, and so many of those first of whom the page says that they took what is missing at this moment. */
const [ASKED, MISSED] = [6, 3];
/** So large a part of it has to be missing without a habit for that one to be named: 14 a night against 13 is nobody's doing. */
const WORTH = 0.2;
export const isDoing = (now: number, without: number, least = 1): boolean => now - without >= Math.max(least, Math.abs(now) * WORTH, Math.abs(without) * WORTH);
/** So often in a night, on average, it has to be missing, and by so many times what chance makes of it. */
const [HALF, CLEAR] = [0.5, 2.5];
const mean = (all: readonly number[]): number => all.reduce((sum, n) => sum + n, 0) / Math.max(1, all.length);
/** Whether nights that have been lived with something and without it can still come to say that it is behind what is counted: one of eight may say the opposite. */
export const mayBeDoing = (times: readonly (readonly [now: number, without: number])[]): boolean => times.filter(([a, b]) => b > a).length <= 1;
/**
 * Whether they do. A village is never twice the same: of 273 things that a habit was blamed for, since three nights after the one had had no more of them without it, half were none of its doing on 27 others. By this it is one of eleven, and of ten that were its doing it finds nearly nine.
 * What there never is without it is so where half of the nights have it.
 */
export function isTheirDoing(times: readonly (readonly [now: number, without: number])[]): boolean {
  const [a, b] = [0, 1].map((k) => mean(times.map((x) => x[k]!))) as [number, number];
  if (!mayBeDoing(times) || !isDoing(a, b, HALF)) return false;
  return b === 0 ? times.filter(([x]) => x > 0).length * 2 >= times.length : plainness(times.map(([x, y]) => x - y)) >= CLEAR;
}
/** Of these the one without which there is least of what is counted on nights like the one to come, where that is its doing: how often it is so with that one, and without. `isTheirs` says of the nights with one and without whether it can be called its doing at all. */
export function* mostTowards(game: Game, session: Session, asked: readonly Habit[], count: (night: Brief) => number, isTheirs: (nights: readonly [Brief, Brief][]) => boolean = () => true): Generator<void, Pick<Doer, 'h' | 'now' | 'without' | 'high'>> {
  const [eve, seconds, { habits }] = [tonight(game, session), nightAhead(session), session.life];
  const now: Eve = { life: eve, habits };
  const found: { h: Habit; without: Eve; now: number; n: number }[] = [];
  const timesOf = (without: Eve, n: number) => nightsSoFar(seconds, now, without, n).map((pair) => pair.map(count) as [number, number]);
  for (const x of asked) {
    const without: Eve = { life: eve, habits: habits.filter((y) => y !== x) };
    const times = (n: number) => timesOf(without, n);
    let n = 0;
    // One night may come to the same, and none to more.
    const may = () => { const all = times(n); return all.every(([a, b]) => b <= a) && all.filter(([a, b]) => a === b).length <= 1; };
    while (n < OTHERS && may()) yield* liveOthers(game, seconds, [now, without], ++n);
    if (!may() || !isTheirs(nightsSoFar(seconds, now, without))) continue;
    const [a, b] = [0, 1].map((k) => Math.round(times(OTHERS).reduce((sum, pair) => sum + pair[k]!, 0) / OTHERS)) as [number, number];
    if (isDoing(a, b)) found.push({ h: x, without, now: a, n: b });
  }
  for (const { h } of found.sort((x, y) => x.n - y.n)) { const it = yield* bearsOut(game, session, h, count); if (it) return it; }
  return { now: 0, without: 0 };
}
/** The most of several is the luckiest as well, so it is asked of as many nights as it takes to say that it is their doing. */
function* bearsOut(game: Game, session: Session, h: Habit, count: (night: Brief) => number): Generator<void, Required<Pick<Doer, 'h' | 'now' | 'without' | 'high'>> | undefined> {
  const [life, seconds, { habits }] = [tonight(game, session), nightAhead(session), session.life];
  const [now, without]: [Eve, Eve] = [{ life, habits }, { life, habits: habits.filter((y) => y !== h) }];
  const times = (n: number) => nightsSoFar(seconds, now, without, n).map((pair) => pair.map(count) as [number, number]);
  for (let n = 1; n <= SURE; n++) {
    yield* liveOthers(game, seconds, [now, without], n);
    if (!mayBeDoing(times(n))) return undefined;
  }
  const [a, b] = [0, 1].map((k) => Math.round(mean(times(SURE).map((x) => x[k]!)))) as [number, number];
  // One a night against one says nothing to anybody.
  return isDoing(a, b) && isTheirDoing(times(SURE)) ? { h, now: a, without: b, high: Math.max(...times(SURE).map(([x]) => x)) } : undefined;
}
/** So much of a place, of 1000, is gone without whoever keeps it going. */
const KEEPS = 250;
/** Whether there is still a place for it to go wrong in: a candle that nobody lights is not blown out, and that is no fault of whoever lights it. */
export const isLeftOver = (p: string) => (nights: readonly (readonly [now: Fare, without: Fare])[]): boolean => mean(nights.map(([a, b]) => gains(a, b).find((x) => x.p === p)?.by ?? 0)) > -KEEPS;
/** So many of all of them are asked on more nights than have been lived to find out what each is worth. */
const BORNE = 3;
/**
 * The same of all habits that there are, once it is known what each of them is worth: those nights have been lived, and say of each how much less of this there is without it. Of 138 bad things in 35 saves that had somebody behind them it misses none, and of 167 that it names somebody for
 * 155 are borne out by eight nights of another evening.
 */
export function* mostOfAll(game: Game, session: Session, count: (night: Brief) => number, isTheirs: (nights: readonly [Brief, Brief][]) => boolean): Generator<void, Pick<Doer, 'h' | 'now' | 'without' | 'high'>> {
  const [life, seconds, { habits }] = [tonight(game, session), nightAhead(session), session.life];
  const now: Eve = { life, habits };
  const some = habits.filter((x) => x.on && !x.nature).flatMap((h) => {
    const nights = nightsSoFar(seconds, now, { life, habits: habits.filter((y) => y !== h) });
    const times = nights.map((pair) => pair.map(count) as [number, number]);
    const [a, b] = [0, 1].map((k) => mean(times.map((x) => x[k]!))) as [number, number];
    return times.length > 0 && mayBeDoing(times) && isDoing(a, b, HALF) && isTheirs(nights) ? [{ h, share: b / a }] : [];
  });
  for (const { h } of some.sort((x, y) => x.share - y.share).slice(0, BORNE)) { const it = yield* bearsOut(game, session, h, count); if (it) return it; }
  return { now: 0, without: 0 };
}
/**
 * Finds whoever did most towards it, on the nights by which every habit is judged: the one without which there is least of it, and on none of them more. One that makes next to no difference has only been there. It is found once for a night, and stays
 * found whatever is done about it. What has been changed before anybody asked cannot be asked about any more.
 */
export function* doerOf(game: Game, session: Session, book: Book, m: Pick<Outcome, 'p' | 'kinds' | 'lack'>): Generator<void, Doer> {
  const known = knownDoer(book, m);
  if (known) return known;
  const what = lackedAt(book, m);
  const [{ life }, left, night] = [session, session.left!, book.was!];
  const did = what === undefined ? [] : [...(book.why.did(m.p, what) ?? [])];
  const evening = new Map(changed(left.habits, session.tried ?? {}).map(({ id, how }) => [id, how]));
  const moves = what === undefined ? undefined : game.pastimes.get(m.p)!.fares!.moves?.[what];
  const all = did.flatMap(([id, { took, ...did }]): Had[] => {
    const [x, how] = [left.habits.find((y) => y.id === id), evening.get(id)];
    return x && took && !wasLent(left, id) ? [{ x, did: { ...did, n: took.n, say: took.say }, ...(how && { how }), ...(moves?.is(took.less) && { moves: true as const }) }] : [];
  });
  const most = Math.max(...all.map((x) => x.did.n));
  const isFirst = (x: Had) => Number(!!x.how && x.did.n >= most * WORTH);
  const hands = all.sort((a, b) => isFirst(b) - isFirst(a) || b.did.n - a.did.n);
  const missed = harmsIn(game, life, m.p).filter((x) => x.what === what).flatMap(({ all }) => all.map((x) => x.h.id)).slice(0, MISSED);
  const asked = [...new Set([...hands.filter(isFirst).map(({ x }) => x.id), ...missed, ...hands.map(({ x }) => x.id)])].slice(0, ASKED).flatMap((id) => life.habits.find((x) => x.id === id && !x.nature && !isSeenTo(session, night, x)) ?? []);
  return keepDoer(book, m, { hands, ...(yield* mostTowards(game, session, asked, timesIn(m), isLeftOver(m.p))) });
}
const keyOf = ({ p, kinds, lack }: Pick<Outcome, 'p' | 'kinds' | 'lack'>): string => JSON.stringify([p, kinds, lack]);
function keepDoer(book: Book, m: Pick<Outcome, 'p' | 'kinds' | 'lack'>, doer: Doer): Doer { (book.doers ??= new Map()).set(keyOf(m), doer); return doer; }
/** What has been found out by now of whose doing this was. */
export const knownDoer = (book: Pick<Book, 'doers'> | undefined, m: Pick<Outcome, 'p' | 'kinds' | 'lack'>): Doer | undefined => book?.doers?.get(keyOf(m));
export const timesIn = ({ kinds }: Pick<Outcome, 'kinds'>) => ({ counts }: Pick<Brief, 'counts'>): number => kinds.reduce((sum, kind) => sum + (counts[kind] ?? 0), 0);
/** The same where none of those is behind it, once it is known what each of all habits is worth. After that nobody is. */
export function* doerOfAll(game: Game, session: Session, book: Book, m: Pick<Outcome, 'p' | 'kinds' | 'lack'>): Generator<void, Doer> {
  const old = knownDoer(book, m);
  if (old?.h || old?.asked) return old;
  const [life, seconds, { habits }] = [tonight(game, session), nightAhead(session), session.life];
  const now: Eve = { life, habits };
  const isKnown = (x: Habit) => !x.on || !!x.nature || askedOn(seconds, now, x.id)?.did === 0 || nightsSoFar(seconds, now, { life, habits: habits.filter((y) => y !== x) }).length > 0;
  return keepDoer(book, m, { hands: [], ...old, asked: habits.every(isKnown) ? 'all' : 'some', ...(yield* mostOfAll(game, session, timesIn(m), isLeftOver(m.p))) });
}
/** Since when it is as it was that night, for a sentence that goes on after its name. */
const SINCE: Partial<Record<How, string>> = { new: 'new since last evening', instead: 'new since last evening', rewritten: 'rewritten last evening', woken: 'awake since last evening', moved: 'with another turn since last evening' };
/** The `name` of a habit with that after it. */
export const sinceWhen = (name: string, { made }: Pick<Habit, 'made'>, how: How | undefined, now: number): string => `${name}, ${(how && SINCE[how]) ?? `written ${sayTime(now - made)} ago`},`;
const sayTook = ({ did: { n, say }, moves }: Pick<Had, 'did' | 'moves'>, take: string | undefined): string => `${moves && take ? `took ${take}` : say}${n > 1 ? `${moves && take ? '' : ', the last of'} ${times(n)}` : ''}`;
/** The same only of what was done to it last evening. */
export const sinceEvening = (name: string, how: How | undefined): string => (how && SINCE[how] ? `${name}, ${SINCE[how]},` : name);
/** What one that is behind it did in that place, for a sentence that goes on after its name: what it took from where something was missing, or else whatever it was at oftenest there. One of another place has only that one named. */
export function didThere(game: Pick<Game, 'pastimes'>, book: Pick<Book, 'why' | 'asked'>, p: string, { h, hands }: Pick<Doer, 'hands'> & { h: Habit }, take?: string): string {
  const [had, did, asked] = [hands.find((x) => x.x.id === h.id), book.why.mostAt(h.id, p), book.asked.get(h.id)?.did ?? 0];
  return had ? sayTook(had, take) : did ? sayTook({ did }, undefined) : `did something${placeOf(h) === p ? '' : ` in the ${game.pastimes.get(placeOf(h))!.name}`}${asked > 0 ? ` ${times(asked)}` : ''}`;
}
/** In a line: the one without which there is less of it, by its `name`, with what it `did`, and how much less, in the words that a lot of it is called by (`many`), so that nobody has to ask what the one has to do with the other. Of nobody that is said. */
export const sayDoerOf = (name: string, did: string, doer: Pick<Doer, 'now' | 'without' | 'high'>, many: string, last?: number): string => `${name} ${did}. ${sayOnAverage(doer, many)}${sayUnusual(doer, last)}`;
/** Of nights like that one, and never to be taken for how often it was that night. */
export const sayOnAverage = ({ now, without }: Pick<Doer, 'now' | 'without'>, many: string): string => `${capital(many)}: ${now} on average, and ${without === 0 ? 'none' : without} without it.`;
/** Where it was far more than that `last` night, and more than on any of those nights: for a sentence that goes on. */
export const sayUnusual = ({ now, high = Infinity }: Pick<Doer, 'now' | 'high'>, last = 0): string => (last > high && last >= 2 * now ? ' Last night was out of the ordinary.' : '');
export const sayNoDoer = ({ asked }: Pick<Doer, 'asked'>): string => `None of ${asked === 'some' ? 'those that the page asked' : 'your habits'} is behind that by itself: without any one of them it is much the same.`;
/** Whoever was behind it by what was told of it, the one that was so oftenest first. */
export function behindIt({ was }: Pick<Book, 'was'>, kinds: readonly string[], habits: readonly Habit[]): Habit[] {
  const often = new Map<number, number>();
  for (const { p, kind, h } of was!.wrongs) if (kinds.includes(`${p}.${kind}`)) often.set(h, (often.get(h) ?? 0) + 1);
  return [...often].sort((a, b) => b[1] - a[1]).flatMap(([id]) => habits.find((x) => x.id === id) ?? []);
}
