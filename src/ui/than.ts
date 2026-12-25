import type { Game } from '../core/game.ts';
import { placeOf } from '../core/habits.ts';
import { inAll, SURE, type Odds } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { points, sayFor } from './again.ts';
import { asTold, liveUndone, nightAhead, nightsSoFar, oddsBetween, purposeSoFar, sayOccasion, tonight, type Eve, type Minded } from './odds.ts';
import { AS_IT_IS, countedBy, helps, isApart, isCounted, isOfDays, nameSubject, sayFirst, sayPurpose, sayUnder, type Purpose } from './purpose.ts';
import type { Session } from './session.ts';
import { sayTell, tellsOf, UNMET, type Tell } from './tells.ts';
import { isAfter } from './common.ts';
import { changesOn, mindedBy, sayHinder, sayLater, sayNoWish, sayUndoes, sayUndone, type Verdict } from './verdict.ts';
import { keyOfWish, nowOf, numberOfWish, sayMuch, subjectOf, wishBetween, type Wished } from './wish.ts';
import { capital, listed } from './words.ts';

/**
 * What is said of a change before it is kept. Somebody who has put another word on a card asks one thing: whether that is better than what they have. So the first sentence answers that and nothing else, with the one thing that decides it, and one more says what it costs. Whatever else is known
 * is there for whoever presses for it. How it would be with no such habit at all is another question, and is never answered before this one: “+1, all in all it helps” over a rule that did 30 with its old words was read three times.
 */

/** Nights with a change held against the same nights with what somebody has now, whether that is a habit with other words or none. */
export interface Between {
  odds: Odds;
  /** What becomes of what the habit is for, of what somebody minds more than any number, of what they want most, and what else is plainly otherwise. */
  purpose?: Purpose | undefined;
  /** What somebody has tried several others against, where this one waits for something else. */
  after?: Purpose | undefined;
  /** Where nights are neither better nor worse by enough to be told in a number: which way they lean all the same, and in what. */
  lean?: Lean | undefined;
  minded: readonly Minded[];
  wish?: Wished | undefined;
  wanted?: string | undefined;
  tells: readonly Tell[];
  /** What comes of it that they have not seen yet, where that is still to be said. */
  unmet?: readonly string[] | undefined;
  /** What of it had been said a while ago to be another number as they have it, by its name, and whether that was of other nights. */
  told?: ReadonlyMap<string, Then>;
}
interface Lean { way: Odds['better']; changes: Odds['changes'] }
interface Then { n: number; others: boolean }
/** Something that there is more or less of for it, and whether that is for the better (1) or for the worse (-1). */
interface Fact {
  way: 1 | -1;
  say: string;
  of?: readonly string[];
  /** So many as they have it. Of what nobody can count there is none. */
  was?: number;
}

/** The numbers that somebody has been told of what they have, with the evening that they are of. */
const told = new WeakMap<Session, Map<string, { n: number; eve: Life }>>();
/** The same number stands for what somebody has whichever words are tried beside it. What is wanted is asked of more nights than all else, so it is counted from there. */
const from = (x: Wished, was: number): Wished => ({ ...x, was, now: Math.max(0, was + x.now - x.was) });
/** Lives nights with `habits` and with those that somebody has, as far as they have not been, for whatever the habit `it` among them changes. */
export function* heldAgainst(game: Game, session: Session, habits: readonly Habit[], it: Habit): Generator<void, Between> {
  const { life } = session;
  const [eve, seconds] = [tonight(game, session), nightAhead(session)];
  const [was, now]: [Eve, Eve] = [{ life: eve, habits: life.habits }, { life: eve, habits }];
  const all = yield* oddsBetween(game, seconds, was, now);
  const odds = asTold(life, all);
  const lean = odds.better === 0 && !odds.torn ? { way: all.better, changes: inAll(nightsSoFar(seconds, was, now, all.nights)).changes } : undefined;
  const chased = isAfter(game, session, it);
  const after = chased && purposeSoFar(game, seconds, was, now, { when: chased.of, dos: [] });
  const [purpose, minded, wished] = [purposeSoFar(game, seconds, was, now, it), yield* mindedBy(game, seconds, was, now, it.id), yield* wishBetween(game, session, was, now)];
  const wish = wished && from(wished, nowOf(game, session, was, wished));
  const but = [...(purpose ? countedBy(purpose) : []), ...(after ? countedBy(after) : []), ...minded.flatMap((x) => x.of ?? []), ...(session.wish ? countedBy(subjectOf(session.wish)) : [])];
  const between: Between = { odds, purpose, after, lean, minded, wish, wanted: session.wish && keyOfWish(session.wish), ...tellsOf(game, life, nightsSoFar(seconds, was, now), it.id, but, (yield* liveUndone(game, seconds, now)).get(it.id)?.acts) };
  const known = told.get(session) ?? told.set(session, new Map()).get(session)!;
  const then = new Map<string, Then>();
  for (const { of, was: n } of factsOf(game, it, between)) if (of && n !== undefined) {
    const old = known.get(of.join());
    if (old && isApart({ was: old.n, now: n })) then.set(of.join(), { n: old.n, others: old.eve !== eve });
    known.set(of.join(), { n, eve });
  }
  return { ...between, told: then };
}

const often = (n: number, each = ''): string => (n === 0 ? 'none' : `${n}${each}`);
/** “fewer days without bread: 3 a night, and 79 as you have it”. That there is more of it or less stands beside whether it is better or worse, so that nobody has to know which is which. How many as they have it is left out where that is read over it already (`isOver`), but for what had been told to be another number. */
function counted(many: string, was: number, now: number, there: boolean, then?: Then, isOver = false): string {
  const each = there ? '' : ' a night';
  if (isOver && !then) return `${now > was ? 'more' : 'fewer'} ${many}: ${often(now, each)}`;
  return `${now > was ? 'more' : 'fewer'} ${many}: ${often(now, each)}, and ${often(was, now === 0 ? each : '')} as you have it${then ? ` (${often(then.n)} ${then.others ? 'a while ago, on other nights' : 'before your last change'})` : ''}`;
}
/** All that speaks for it and against it, what counts most first, and each thing once. */
function factsOf(game: Game, x: Pick<Habit, 'when' | 'dos'>, { odds, purpose, after, minded, wish, tells, told }: Between, over?: string): Fact[] {
  const all: Fact[] = [];
  const add = (way: number, of: readonly string[], say: string, was?: number) => { if (way !== 0 && !all.some((y) => y.of?.some((z) => of.includes(z)))) all.push({ way: way > 0 ? 1 : -1, say, of, ...(was !== undefined && { was }) }); };
  const adds = (way: number, of: readonly string[], many: string, was: number, now: number, there = false) => { if (was !== now) add(way, of, counted(many, was, now, there, told?.get(of.join()), of.join() === over), was); };
  const named = (y: Purpose): string => nameSubject(game, undefined, y).replace(/^./, (c) => c.toLowerCase());
  if (wish) numberOfWish(game, wish).match(/^[+−]/) ? add(wish.way, countedBy(wish), sayMuch(game, wish)) : adds(wish.way, countedBy(wish), named(wish), wish.was, wish.now, wish.part !== undefined);
  // Whoever is lost comes before what it is for.
  const mind = (some: readonly Minded[]) => { for (const { good, of = '', often: n, say } of some) n ? adds(good ? 1 : -1, [of], n.say, n.was, n.now, n.there) : add(good ? 1 : -1, [of], say); };
  mind(minded.filter((y) => y.loss));
  for (const y of [after, purpose]) if (y?.differs) adds(helps(game, y), countedBy(y), named(y), y.was, y.now, y.part !== undefined);
  mind(minded.filter((y) => !y.loss));
  for (const { of, was, now, way } of tells) if (of !== undefined && way !== 0) { const [p, kind] = of.split(/\.(.*)/s) as [string, string]; adds(way, [of], game.pastimes.get(p)!.tales[kind]!.many!, was, now); }
  const isTold = new Set(all.flatMap((y) => y.of ?? []));
  for (const way of [1, -1] as const) for (const say of sayFor(game, (odds.split ? changesOn(odds.split, way) : odds.changes).filter(({ p, key }) => !isTold.has(`${p}.${key}`)), way, placeOf(x))) all.push({ way, say });
  return all;
}

/** Whether it is better than what somebody has (1), or worse (-1): by what they want most where it does anything for that, or against it. */
export const wayThan = ({ odds, wish }: Pick<Between, 'odds' | 'wish'>): -1 | 0 | 1 => wish?.way ?? odds.better;
/** By how much. It is the number that the line about the evening has once it is kept. */
export const numberThan = (game: Game, { odds, wish }: Pick<Between, 'odds' | 'wish'>): string => (wish ? numberOfWish(game, wish) : odds.better === 0 ? '' : `${odds.better > 0 ? '+' : '−'}${points(odds.by)}`);

export interface Than {
  /** Whether it is better than what they have, because of what, and what it costs. */
  say: string;
  /** All else. */
  rest: string;
}
const join = (...all: (string | false | undefined)[]): string => all.filter(Boolean).join(' ');
const GOES = { 1: 'Better', '-1': 'Worse' } as const;
const with_ = (say: string | undefined): string => (say === undefined ? '' : `, with ${say}`);
/** Whether it is better than what they have, with the `reason` and the `price`. That it is neither is said of a whole night: the page of a place may speak of the next day, or of a year. Where nights do not agree it is told on how many of them it is so, and what the others have. `why` is what is in its way where nothing comes of it. */
function sayAnswer(way: -1 | 0 | 1, { torn, split, nights = 0 }: Odds, reason?: string, price?: string, why = ''): string {
  const but = price === undefined ? '' : ` But ${price}.`;
  if (way !== 0) return `${GOES[way]} than what you have${with_(reason)}.${but}`;
  if (split) {
    const [most, few] = [split.better.n, split.worse.n].sort((a, b) => b - a) as [number, number];
    const goes = leanOf(split);
    return `${GOES[goes]} than what you have on ${most} of ${nights} nights${with_(reason)}. ${GOES[-goes as 1 | -1]} on ${often(few)}${few === 0 ? `.${but}` : `${with_(price)}.`}`;
  }
  return `${torn ? 'Better than what you have on some nights, and worse on others' : `Over a whole night no better and no worse than what you have${why}`}${with_(reason)}.${but}`;
}
/** Which way most of these nights go. */
const leanOf = ({ better, worse }: NonNullable<Odds['split']>): 1 | -1 => (worse.n > better.n ? -1 : 1);
/** `v` is what the habit is worth beside nights without it, `untried` why nothing at all comes of it, `isTheirs` that there is one of theirs which it would take the place of, and `over` what is counted already over the list that `say` is for, as in `countedBy`. */
export function sayThan(game: Game, life: Life, x: Habit, v: Verdict, b: Between, untried = '', isTheirs = false, over?: string): Than {
  const { odds, purpose, wish } = b;
  const [way, facts] = [wayThan(b), factsOf(game, x, b, over)];
  const [good, bad] = [1, -1].map((side) => facts.filter((y) => y.way === side)) as [Fact[], Fact[]];
  const [mine, others] = (way || (odds.split && leanOf(odds.split)) || 1) < 0 ? [bad, good] : [good, bad];
  // What can be counted says more than that there is more of something, and nobody could weigh a price that is not.
  const isCounted = (y: Fact) => y.was !== undefined;
  const reason = (mine.find(isCounted) ?? mine[0])?.say;
  const price = wish && odds.better === -way ? `all in all nights are ${sayBy(odds)}` : (others.find(isCounted) ?? (way === 0 && odds.split ? others[0] : undefined))?.say;
  /** Nothing is clear, and it is told what else comes of it, or why nothing does. */
  const isPlain = way === 0 && !reason && !price;
  const [undone, occasion] = [sayUndone(game, life, x.id, v, true), v.idle ? '' : sayOccasion(game, life, x, v)];
  const [own, ...neither] = b.tells.filter((y) => y.way === 0).map((y) => sayTell(game, life, y, AS_IT_IS)).filter(Boolean);
  const hinder = isPlain && !undone && !v.idle && v.acts ? sayHinder(game, life, x, v.acts) : '';
  // A card that holds it back is something to change, and comes before whatever else it does.
  const isOwn = isPlain && !untried && !undone && !!own && !hinder.startsWith(': “');
  const why = !odds.torn && !occasion && !isOwn ? hinder : '';
  const isDays = isPlain && !odds.torn && !!purpose && isOfDays(life, purpose);
  const isUnmet = !!b.unmet && !untried && !price && way >= 0;
  const answer = untried && isPlain ? '' : isDays ? sayPurpose(game, life, purpose) : sayAnswer(way, odds, reason, untried ? undefined : price, why);
  // But for a card or another habit in its way, which somebody can do something about, whoever has written it against something reads first what became of that: “no better and no worse” over a trouble that has gone down to a third is no answer to them.
  const aim = way === 0 && !wish && !odds.torn && !untried && !isDays && !why.startsWith(': “') && !occasion ? sayAim(game, life, b, facts, isOwn ? own : '', over) : '';
  const say = join(aim || answer, untried, isUnmet && UNMET, isPlain && undone, isPlain && occasion, isOwn && !aim && own);
  // “Grain for fewer of them” tells nobody anything who reads how many days without bread there are.
  const left = (all: readonly Fact[]) => all.filter((y) => !say.toLowerCase().includes(y.say.toLowerCase()) && (isCounted(y) || !all.some(isCounted))).map((y) => y.say).join('; ');
  const [pros, cons] = [left(good), left(bad)];
  const isAim = !!purpose && facts.some((y) => y.of?.some((z) => countedBy(purpose).includes(z)));
  const rest = join(
    way !== 0 && !wish && !!odds.nights && (odds.nights < SURE ? `So it is on each of ${odds.nights} nights.` : `So it is on ${odds.nights} nights together.`),
    !!wish && odds.better === way && `All in all nights are ${sayBy(odds)}.`,
    pros && `For it: ${pros}.`, cons && `Against it: ${cons}.`,
    !isDays && !isAim && !aim && sayFirst(game, life, purpose, AS_IT_IS), !isOwn && own, ...neither,
    (!why || !!aim) && hinder && `${capital(hinder.replace(/^(: |, though )/, ''))}.`,
    b.unmet && !isUnmet && UNMET, sayLater(v), !isPlain && undone, sayUndoes(game, life, v), !isPlain && occasion,
    sayNoWish(game, { ...b, idle: v.idle }), isTheirs && !v.idle && sayWithout(game, v));
  return { say, rest };
}
/** What became of what it was written for, then what else is otherwise and what it is paid for with, and at last what the night comes to. Nothing where nobody counts that. */
function sayAim(game: Game, life: Life, { purpose, after, lean = { way: 0, changes: [] } }: Between, facts: readonly Fact[], own = '', over?: string): string {
  const of = after?.differs ? after : purpose;
  if (!of || of.part !== undefined || of.never || of.half || !isCounted(of)) return '';
  const mine = facts.find((y) => y.of?.some((z) => countedBy(of).includes(z)));
  const first = mine ? `${capital(mine.say)}.` : countedBy(of).join() === over && !isOfDays(life, of) ? sayUnder(game, life, of) : sayFirst(game, life, of, AS_IT_IS);
  const good = mine && mine.way > 0;
  // What can be counted comes first, and what it goes by where nothing can.
  const other = facts.find((y) => y !== mine && y.was !== undefined && (!mine || y.way !== mine.way));
  const cost = good && !other ? sayFor(game, lean.changes, -1, undefined, 2) : [];
  const leans = lean.way === 0 ? 'comes to the same' : `is a little ${lean.way > 0 ? 'better' : 'worse'} for it`;
  return join(first, other ? `But ${other.say}.` : cost.length > 0 && `But ${listed(cost)}.`, own, `All in all the night ${leans}.`);
}
const sayBy = ({ better, by }: Pick<Odds, 'better' | 'by'>): string => `${better > 0 ? 'better' : 'worse'}, by ${points(by)}`;
/** How it would be with no such habit at all, for whoever has one: that is what its number in the list is of. Of what is wanted it is only said how much more or less there would be, since how many there are stands there already. */
const sayWithout = (game: Game, { odds, wish }: Pick<Verdict, 'odds' | 'wish'>): string => (wish ? `With no such habit: ${sayMuch(game, { ...wish, was: wish.now, now: wish.was, way: wish.way > 0 ? -1 : 1 })}.`
  : odds.torn ? '' : `With no such habit nights ${odds.better === 0 ? 'come to the same' : `are ${sayBy({ better: odds.better > 0 ? -1 : 1, by: odds.by })}`}.`);
