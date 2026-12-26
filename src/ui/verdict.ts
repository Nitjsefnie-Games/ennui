import { MOVED, onAverage, withDraft } from '../core/again.ts';
import { quoted, sayTale } from '../core/chronicle.ts';
import { lastNight, type Told as Foretold } from '../core/evening.ts';
import { fray, SPENT as REMEMBERED, type Game } from '../core/game.ts';
import { placeOf, waitsLike } from '../core/habits.ts';
import { ACT, OTHERS, SURE, type Odds, type Side } from '../core/odds.ts';
import type { Judged } from '../core/save.ts';
import type { Habit, Life, Tale, Tick } from '../core/types.ts';
import { ageOf, askingOf, type Age, type Asking } from './age.ts';
import { points, sayFor } from './again.ts';
import { abreast } from './frames.ts';
import { sayCard } from './habits.ts';
import { inVain, sayInVain } from './invain.ts';
import { MANY } from './kept.ts';
import { changedAt } from './moment.ts';
import { askedOn, asTold, countOf, earlier, gainsOf, isEvening, isLuck, isMostlyIdle, lastEve, twinOf, justNow, knownOdds, liveOthers, liveUndone, liveWhile, mayBeBetter, mayMind, mindedOf, nextEve, nightAhead, nightsSoFar, oddsBetween, onceFor, othersLike, purposeSoFar, range, sayOccasion, sayOften, settledIn, takes, tonight, undoneShare, type AskedOn, type Calling, type Eve, type Minded, type OtherWay } from './odds.ts';
import { asClearly, countedBy, helps, isCounted, isOfDays, sayBut, sayFirst, sayPurpose, type Purpose } from './purpose.ts';
import type { Session } from './session.ts';
import { sayTurnedOver } from './since.ts';
import { childOf, children } from '../twists/children.ts';
import { foretold } from '../twists/foretold.ts';
import { athome, past } from '../twists/past.ts';
import { happenedIn } from '../twists/telling.ts';
import { sayTells, tellsOf, type Tell } from './tells.ts';
import { hasDone, lostCards, sayLost, sayWaits } from './why.ts';
import { inTheirWay, isSameAsWish, keyOfWish, movedAlong, nowOf, numberOfWish, sayMuch, sayWanted, sayWished, subjectIn, subjectOf, weigh, wishBetween, type Told, type Wished } from './wish.ts';
import { capital, listed, nameIn, sayNever, sayTime, sinceThen } from './words.ts';
import { times } from './worth.ts';

/**
 * What is said of a habit, and there is nothing else, wherever it is said: over its cards, in the list, where several are left out, and in the morning. It is what most nights that begin like this
 * evening are with it, held against the same nights without it, everything else being as it is now.
 *
 * No sentence here can contradict its number or another one, since all of them are made from the same `Verdict` in one place (`sayVerdict`): what a habit was written for stands first, `side` says which way all of it goes, and of what goes
 * different ways the second comes after a “but”. What does not go the same way on every night speaks for nothing.
 */

export interface Worth {
  /** How much better or worse they go with it. */
  odds: Odds;
  /** What it does to what somebody minds more than any number, the dearest first. */
  minded: readonly Minded[];
  /** What became of what it was written for. */
  purpose?: Purpose | undefined;
  /** It does nothing on any of them. */
  idle: boolean;
  /** Of one that does nothing: whether it is called all the same, and when that was found out. */
  asked?: boolean;
  at?: Tick;
  /** On how many of these nights anything called it. Nobody knows in a save from before that was asked. */
  called?: Calling;
  /** How it was asked on them, and what was in its way. */
  acts?: AskedOn;
  /** What it does for what the player wants most, where that is clear, and what they wanted when that was found out: see `keyOfWish`. */
  wish?: Wished | undefined;
  wanted?: string | undefined;
  /** What else is plainly otherwise on these nights because of it, and whether there is anything bad among it that nobody has met yet: see `tells.ts`. */
  tells?: readonly Tell[];
  unmet?: true;
  /** What it was asked of: see `ageOf`. Nobody knows in a save from before that was kept. */
  of?: Asking;
}
/** Another way to write it. `child`: it is the way of its child, which can be let have it with one press. */
export interface Way extends OtherWay {
  child?: true;
}
/** What to do about it. Each of them has been tried: one that says `rest` has been left out of all that there is now, and one that says `change` has another way in which it did more good. */
export type Word = 'leave' | 'rest' | 'change' | 'redo';
/** What it and others do to the same things in the same moment, on a night like this one. */
export interface Clash {
  /** Most of what it does is taken back at once: how often it does something, how often that is so, and which of the others does it most often, and how often. */
  undone?: { n: number; times: number; by: number; most: number };
  /** Those of whom that is so for its doing, whoever loses the most by it first. */
  undoes?: readonly { id: number; most: number }[];
  /** What its place says of most of what it does: that it has done the same too often. And how often it would on a night like this one. */
  tired?: Tale;
  tiredly?: number;
}
export interface Verdict extends Worth, Clash {
  /** None for as long as that is not known. */
  word?: Word | undefined;
  way?: Way | undefined;
  /** By how much most nights are better once that is done, of 1000, or what comes of it for what is wanted, where it is done for that. */
  by?: number;
  gains?: Wished | undefined;
  /** As in `Found`. */
  costs?: number;
  over?: true;
  turned?: Turned;
  turnedOver?: string;
  soon?: Soon;
  /** What there is against one that is to be redone. */
  why?: string;
  /** What its own place has said against it since the last evening, where it does more good than that all the same. */
  blamed?: string;
  /** Of how many of them its place says the same, with this one. */
  like?: number;
  /** It has nothing to do for as long as what it waits for is over. */
  waits?: true;
  /** Its place has said the same of others that can rest, and other nights may be worse without this one. */
  stays?: true;
  /** How often it has done something since the last evening. Undefined where nobody knows. */
  since?: number | undefined;
  /** Why its number is not of now, where it is not, and whether it is asked again just now. */
  age?: (Age & { asked: boolean }) | undefined;
  /** The number that it had until it was asked again, where that was clearly another one. */
  before?: string;
}

/** By how much, of 1000, nights of the evening before the last night go better for something, and by how much nights like this one do. */
export interface Turned {
  then: number;
  now: number;
}
/** By how much, of 1000, nights like this one are worse with something, and by how much those of the evening after the coming night are better. */
export interface Soon {
  now: number;
  next: number;
}
/** No more than such a share of what a habit does may be taken back at once by another, or it is no way to write it, unless it was so before. */
const UNDONE = 0.25;
/** So many of those that do harm are gone through at a time. The next ones have their turn once something has been done about these. */
const FEW = 3;

/** More than such a share of what a habit does is most of it, and fewer times a night are not worth a word. */
const [MOSTLY, SOME] = [0.5, 4];

export const NOTHING: Odds = { better: 0, by: 0, changes: [] };
const TORN: Odds = { ...NOTHING, torn: true };
const without = (habits: readonly Habit[], id: number): readonly Habit[] => habits.filter((x) => x.id !== id);

/** Rules of a life by which it makes no odds how often a habit is called, once it has somewhere to go: of 963 nights without one that had done nothing in them all were the same, and under two of the others five of 27 were not. */
const UNCOUNTED: readonly string[] = [past.id, foretold.id, children.id];
/** After so many nights it can be known already that no number can come of the others any more. */
const SAME = 2;
/** Whether what it is for may still turn out to be another number without it: it has gone the same way on each of the nights so far, by as much as is worth a word. */
const mayDiffer = (x: Purpose | undefined): boolean => !!x?.steady && Math.abs(x.now - x.was) * 4 >= Math.max(x.now, x.was, 1);
/** Lives those nights with it and without it. Where it is only for a list, no more of them than it takes to know that there is nothing to be said. */
export function* worthOf(game: Game, session: Session, habits: readonly Habit[], id: number, short = false): Generator<void, Worth> {
  const of = askingOf(game, tonight(game, session), habits, habits.find((x) => x.id === id)!);
  const worth = yield* worthInAll(game, session, habits, id, short);
  return { ...worth, of, ...(session.wish && (yield* worthForWish(game, session, habits, id, worth.idle))) };
}
/** What it does for what the player wants most, by the same nights as far as they go. */
function* worthForWish(game: Game, session: Session, habits: readonly Habit[], id: number, idle: boolean): Generator<void, Pick<Worth, 'wish' | 'wanted'>> {
  const eve = tonight(game, session);
  return { wanted: session.wish && keyOfWish(session.wish), wish: idle ? undefined : yield* wishBetween(game, session, { life: eve, habits: without(habits, id) }, { life: eve, habits }) };
}
/** Whether something else was wanted when that was found out, or nothing. */
const isUnasked = ({ wish }: Pick<Session, 'wish'>, { wanted = '' }: Worth): boolean => wanted !== keyOfWish(wish);
/** What somebody minds of these nights for having this habit in the second evening. Whom another habit loses in the very moment that it does something, that one loses, however many there are to be lost for this one. */
export function* mindedBy(game: Game, seconds: Tick, was: Eve, now: Eve, id: number): Generator<void, Minded[]> {
  const did = yield* liveUndone(game, seconds, now);
  const theirs = new Set([...did].flatMap(([h, { acts }]) => (h === id ? [] : [...acts])));
  return mindedOf(game, now.life, seconds, was, now).filter((y) => !(y.loss && theirs.has(y.of!) && !did.get(id)?.acts.has(y.of!)));
}
function* worthInAll(game: Game, session: Session, habits: readonly Habit[], id: number, short: boolean): Generator<void, Worth> {
  const { life } = session;
  const seconds = nightAhead(session);
  const does = function* (on: Life): Generator<void, boolean> { yield* liveOthers(game, seconds, [{ life: on, habits }]); return askedOn(seconds, { life: on, habits }, id)!.did > 0; };
  let eve = tonight(game, session);
  yield* liveUndone(game, seconds, { life: eve, habits });
  // What somebody has done since the evening began may be just what it waits for.
  const idle = !(yield* does(eve)) && (eve.now === life.now || !(yield* does((eve = justNow(game, session)))));
  const on = askedOn(seconds, { life: eve, habits }, id)!;
  const asked = { called: [on.calling, on.nights] as const, acts: on, ...(idle && { asked: on.asked > 0, at: life.now }) };
  const [was, now]: [Eve, Eve] = [{ life: eve, habits: without(habits, id) }, { life: eve, habits }];
  const x = habits.find((y) => y.id === id)!;
  const purpose = (from: Eve, n?: number) => purposeSoFar(game, seconds, from, now, x, n);
  // One that never does anything changes nothing, unless the rules of this life count how often a habit is called.
  if (idle && (life.twists.length === 0 || ((short || eve === tonight(game, session)) && athome(life, x) && life.twists.every((y) => UNCOUNTED.includes(y))))) return { odds: { ...NOTHING, nights: OTHERS }, minded: [], idle, ...asked, purpose: asItIs(game, session, habits, x, idle) };
  if (short) for (let n = SAME; n < OTHERS; n++) {
    yield* liveOthers(game, seconds, [was, now], n);
    const gains = gainsOf(seconds, was, now, n);
    if (isLuck(seconds, was, now, n) && !mayMind(game, life, seconds, was, now, n) && !mayDiffer(purpose(was, n))) return { odds: gains.every((by) => Math.abs(by) < MOVED) ? NOTHING : TORN, minded: [], idle, ...asked, purpose: asItIs(game, session, habits, x, idle) };
  }
  const odds = asTold(life, yield* oddsBetween(game, seconds, was, now));
  // What follows takes about as long again.
  yield;
  // Whatever is counted is counted on the nights of this evening, also where a habit has something to do only since a moment ago: the same evening has the same number, whoever asks and with whichever words.
  if (eve !== tonight(game, session)) return { odds, minded: [], idle, ...asked, purpose: asItIs(game, session, habits, x, false) };
  const [minded, mainly] = [yield* mindedBy(game, seconds, was, now, id), purpose(was)];
  const but = [...(mainly ? countedBy(mainly) : []), ...minded.flatMap((y) => y.of ?? []), ...(session.wish ? countedBy(subjectOf(session.wish)) : [])];
  const { tells, unmet } = tellsOf(game, life, nightsSoFar(seconds, was, now), id, but, (yield* liveUndone(game, seconds, now)).get(id)?.acts);
  return { odds, minded, purpose: mainly, idle, ...asked, tells, ...(unmet && { unmet: true }) };
}

/** What a habit is for, as it is on nights like this one with all of these: whichever of them is asked, this count is the same. Without one that is `idle` it is so as well, and of any other that is not known. */
function asItIs(game: Game, session: Session, habits: readonly Habit[], x: Pick<Habit, 'when' | 'dos'>, idle: boolean): Purpose | undefined {
  const eve: Eve = { life: tonight(game, session), habits };
  const purpose = purposeSoFar(game, nightAhead(session), eve, eve, x);
  return purpose && !idle ? { ...purpose, half: true } : purpose;
}
/** Whether what was counted for it is of other habits than there are now: then the count with it is another one than theirs. Those nights have been lived by then. */
function isOutdated(game: Game, session: Session, habits: readonly Habit[], x: Habit, { purpose, minded, wish, tells = [] }: Worth): boolean {
  const eve: Eve = { life: tonight(game, session), habits };
  return (!!wish && nowOf(game, session, eve, wish) !== wish.now) || (!!purpose && isCounted(purpose) && asItIs(game, session, habits, x, true)!.now !== purpose.now)
    || [...minded.map(({ of, often }) => ({ of, now: often?.now })), ...tells].some(({ of, now }) => !!of && now !== undefined && now !== countOf(game, nightAhead(session), eve, of))
    || tells.some(({ h, now }) => { const on = h === undefined ? undefined : askedOn(nightAhead(session), eve, h); return !!on && Math.round(on.did / on.nights) !== now; });
}
/** The same habit with its counts as they are by now. Its number stays, since the evening is the same one. */
function* recounted(game: Game, session: Session, habits: readonly Habit[], x: Habit, old: Worth, short = false): Generator<void, Worth> {
  const wish = old.wish && movedAlong(old.wish, nowOf(game, session, { life: tonight(game, session), habits }, old.wish));
  // Nights take time: in a list, where it made no difference, it is only said how it is with the others.
  const { tells: _, unmet: __, ...others } = old;
  if (old.idle || (short && !old.purpose?.differs && old.minded.every((y) => !y.often))) return { ...others, wish, purpose: asItIs(game, session, habits, x, old.idle) };
  const { purpose, minded, tells, unmet } = yield* worthInAll(game, session, habits, x.id, short);
  return { ...others, purpose, minded, wish, ...(tells && { tells }), ...(unmet && { unmet }) };
}

/** From so much on, of 1000, two numbers are not the same to whoever has read both. What chance makes of one is less. */
export const APART = 50;
export const signed = ({ better, by }: Pick<Odds, 'better' | 'by'>): number => (better === 0 ? 0 : by);
/** Whether one is no other number than chance makes of it. */
const isSameNumber = (a: Odds, b: Odds): boolean => !!a.torn === !!b.torn && a.better === b.better && Math.abs(signed(a) - signed(b)) < APART;
/** The same habit asked again, since something has changed that its number hangs on. Where that comes to the same but for chance it keeps the number that somebody has read, and that is of now again. */
function* renewed(game: Game, session: Session, habits: readonly Habit[], x: Habit, old: Worth, short = false): Generator<void, Worth> {
  const worth = yield* worthOf(game, session, habits, x.id, short);
  return isSameNumber(old.odds, worth.odds) ? { ...worth, odds: { ...worth.odds, by: old.odds.by } } : worth;
}

/** By how much nights that begin with an evening go better for it. */
function* onEve(game: Game, session: Session, life: Life, was: readonly Habit[], now: readonly Habit[]): Generator<void, number> {
  const [both, seconds]: [[Eve, Eve], Tick] = [[{ life, habits: was }, { life, habits: now }], nightAhead(session)];
  yield* liveOthers(game, seconds, both);
  return gainsOf(seconds, ...both).reduce((sum, by) => sum + by, 0) / OTHERS;
}
/** The same of the evening before the last night: nothing where there was none. */
export function* onLastEve(game: Game, session: Session, was: readonly Habit[], now: readonly Habit[]): Generator<void, number | undefined> {
  const life = lastEve(session);
  return life && (yield* onEve(game, session, life, was, now));
}
/** The same of the evening after a coming night that is had with it. */
function* onNextEve(game: Game, session: Session, was: readonly Habit[], now: readonly Habit[]): Generator<void, number> {
  return yield* onEve(game, session, yield* nextEve(game, session, now), was, now);
}
/**
 * Whether something still does no harm once another morning has come. All nights of this evening can be alike in something that is over by then: with a strip of felt under the door no draught puts the candle out on any of them, and a hand round it only costs light, until the next letter takes
 * the felt along. And what does good for a night can leave a place such that the opposite does good after it.
 * Of 40 pieces of advice in the evenings and mornings of 36 saves four made the nights of the next morning worse by 2 or more, and 22 better. With this evening asked none of those four is left, and 21 of the others.
 */
export function* lasts(game: Game, session: Session, was: readonly Habit[], now: readonly Habit[]): Generator<void, boolean> {
  return (yield* onNextEve(game, session, was, now)) > -ACT;
}
/**
 * Whether it is worth telling somebody to do what makes nights like this one better by so much. How a place stands on one evening is no way to know what the next will be like, so the evening before has its say, and counts as much: of 33 changes that all but one
 * of eight nights had spoken for nine made the nights of the next morning worse by 2 or more. Of the 18 for which both evenings speak on average that is one, and seven made them better by as much, which none of the others did.
 */
export const isWorth = (now: number, then: number | undefined): boolean => (then === undefined ? now : (now + then) / 2) >= ACT;
/** The same of a change that makes nights like this one better by so much. */
export function* isAdvised(game: Game, session: Session, was: readonly Habit[], now: readonly Habit[], by: number): Generator<void, boolean> {
  return isWorth(by, yield* onLastEve(game, session, was, now)) && (yield* lasts(game, session, was, now));
}
/** Whether an evening that went `then` for a wish speaks against what goes this `way` for it on another, and `costs` so much all in all. */
export const isAgainstIt = (way: number, then: number | undefined, costs: number): boolean => (costs >= ACT ? then !== way : then === -way);
/** Whether the evening before the last night says the opposite of what something does for what is wanted, or, where that costs more than it is worth doing something about all in all, does not say the same: a habit that is to be kept on one evening is not in the way on the next. The evening after the coming night has to say nothing against it either. */
export function* isDenied(game: Game, session: Session, was: readonly Habit[], now: readonly Habit[], { way }: Wished): Generator<void, boolean> {
  const { wish } = session;
  if (!wish) return false;
  const [last, eve, seconds] = [lastEve(session), tonight(game, session), nightAhead(session)];
  const wayOn = function* (life: Life): Generator<void, 1 | -1 | undefined> {
    const both: [Eve, Eve] = [{ life, habits: was }, { life, habits: now }];
    yield* liveOthers(game, seconds, both);
    return weigh(game, subjectOf(wish), nightsSoFar(seconds, ...both))?.way;
  };
  if (last && isAgainstIt(way, yield* wayOn(last), -onAverage(gainsOf(seconds, { life: eve, habits: was }, { life: eve, habits: now })))) return true;
  return (yield* wayOn(yield* nextEve(game, session, now))) === -way;
}
/** Whether these nights go better by enough for having the one set of habits in the place of the other, on twice as many of them, and nothing is lost by it that somebody minds, or wants. */
export function* isSure(game: Game, session: Session, was: readonly Habit[], now: readonly Habit[]): Generator<void, Odds | undefined> {
  const { life } = session;
  const [eve, seconds] = [tonight(game, session), nightAhead(session)];
  const both: [Eve, Eve] = [{ life: eve, habits: was }, { life: eve, habits: now }];
  // Nobody goes on once a second night has spoken against it.
  for (let n = 2; n < SURE; n++) {
    yield* liveOthers(game, seconds, both, n);
    if (gainsOf(seconds, ...both, n).filter((by) => by < MOVED).length > 1) return undefined;
  }
  const odds = asTold(life, yield* oddsBetween(game, seconds, ...both, SURE));
  return odds.better > 0 && odds.by >= ACT && !mindedOf(game, life, seconds, ...both, SURE).some((x) => !x.good) && (yield* wishBetween(game, session, ...both))?.way !== -1 && (yield* isAdvised(game, session, was, now, odds.by)) ? odds : undefined;
}
/** Whether nights are so much worse with it, all in all, that something may be done about it. */
const costsNights = ({ odds }: Pick<Worth, 'odds'>): boolean => odds.better < 0 && odds.by <= -ACT;
/** The same of what is to go by: where somebody has said what they want, what stands in the way of that does harm, and what helps it does none, whatever else comes of it. */
export const doesHarm = ({ odds, wish }: Pick<Worth, 'odds' | 'wish'>): boolean => (wish ? wish.way < 0 : costsNights({ odds }));
/** What does something for a wish, or against it, comes before all that does not. */
const FIRST = 1e6;
/** How much good it does, or below 0 harm, to be put in order by. */
export const weightOf = ({ odds, wish }: Pick<Worth, 'odds' | 'wish'>): number => (wish ? wish.way * (FIRST + wish.by) : odds.better === 0 ? 0 : odds.by);
/** The way of its child, where it has one: that is another way that is there already. */
function itsChild(life: Life, x: Habit): Way | undefined {
  const child = life.habits.includes(x) ? childOf(life, x) : undefined;
  if (!child) return undefined;
  const draft = { id: x.id, name: child.name, when: x.when, ifs: child.ifs, dos: child.dos };
  // One card less is the first that is not there any more.
  const gone = child.ifs.length < x.ifs.length ? 1 + x.ifs.findIndex((c, i) => JSON.stringify(c) !== JSON.stringify(child.ifs[i])) : undefined;
  return { at: gone ?? changedAt(x, draft) ?? 0, draft, child: true };
}
/** The one of these ways to write a habit that does the most good on those nights, where one does. */
function* betterWay(game: Game, session: Session, habits: readonly Habit[], x: Habit, ways: readonly Way[], wished = false): Generator<void, Required<Pick<Found, 'way' | 'by'>> & Pick<Found, 'gains'> | undefined> {
  const { life } = session;
  const [eve, seconds] = [tonight(game, session), nightAhead(session)];
  const good: ({ way: Way; now: readonly Habit[]; by: number; gains?: Wished } | undefined)[] = [];
  const none: Eve = { life: eve, habits: without(habits, x.id) };
  /** Whether somebody is lost for it like that as well: nobody is told to write it so, however good it is for all else. */
  const costs = function* (now: Eve): Generator<void, boolean> { yield* liveOthers(game, seconds, [none, now]); return (yield* mindedBy(game, seconds, none, now, x.id)).some((y) => y.loss); };
  yield* abreast(ways.map(function* (way, i): Generator<void, void> {
    const now = withDraft({ ...life, habits: [...habits] }, way.draft);
    const both: [Eve, Eve] = [{ life: eve, habits }, { life: eve, habits: now }];
    if (wished) {
      const gains = yield* wishBetween(game, session, ...both);
      if (gains && gains.way > 0 && !isMostlyIdle(seconds, both[1], x.id)) good[i] = { way, now, by: gains.by, gains };
      return;
    }
    // Two that say no are too many.
    let no = 0;
    for (let n = SAME; n <= OTHERS && no < 2; n++) { yield* liveOthers(game, seconds, both, n); no = gainsOf(seconds, ...both, n).filter((by) => by < MOVED).length; }
    // Those that do not agree are asked for as long as it may still be good for most of them.
    if (no > 1 || (!knownOdds(seconds, ...both) && !(yield* liveWhile(game, seconds, both, SURE, (n) => mayBeBetter(seconds, ...both, n))))) return;
    const odds = asTold(life, yield* oddsBetween(game, seconds, ...both));
    // What does good only by doing nothing is no better way, but a reason to let it rest.
    if (odds.better > 0 && odds.by >= ACT && !isMostlyIdle(seconds, both[1], x.id)) good[i] = { way, now, by: odds.by };
  }));
  // The best of many is the luckiest as well, so it is asked of more nights, and the next one after it.
  let asked = 0;
  for (const { way, now, by, gains } of good.filter((x) => x !== undefined).sort((a, b) => b.by - a.by)) {
    if (asked === 2) break;
    // What other evenings say against one is only asked of those that would be named.
    if ((gains && (yield* isDenied(game, session, habits, now, gains))) || (yield* costs({ life: eve, habits: now }))) continue;
    asked += 1;
    // For a wish as many have been asked already.
    const odds = gains ? { by } : yield* isSure(game, session, habits, now);
    if (odds && !isMostlyIdle(seconds, { life: eve, habits: now }, x.id, SURE) && (yield* undoneShare(game, seconds, { life: eve, habits: now }, x.id)) <= Math.max(UNDONE, yield* undoneShare(game, seconds, { life: eve, habits }, x.id))) return { way, by: odds.by, ...(gains && { gains }) };
  }
  return undefined;
}

/** What is to be done, and what it does where more nights than before have had to be asked for that. */
export interface Found {
  word: Word;
  way?: Way | undefined;
  /** By how much nights are better like that, of 1000. */
  by?: number;
  gains?: Wished | undefined;
  /** How much worse nights are for it all in all, where it is done for what is wanted. */
  costs?: number;
  /** It was in the way of what is wanted, and is not any more beside what there is now. */
  over?: true;
  /** The evening after the coming night has been asked as well. Advice in a save from before that was is found out anew. */
  ahead?: true;
  odds?: Odds;
  /** Nothing is to be done about it, since the evening before the last night says the opposite of this one: how much good it did then, and does now. Of another way it is the one that somebody had until that evening, which was the worse one then. */
  turned?: Turned;
  /** On the evening before the last night the opposite was said of it: that it was, and what has changed since. */
  turnedOver?: string;
  /** Nothing is to be done about it, since it does harm only on nights like this one, and good again once another morning has come. */
  soon?: Soon;
}
/** The same with that. */
function* beside(game: Game, session: Session, x: Habit, worth: Worth, found: Found): Generator<void, Found> {
  const { word, turned } = found;
  const way = word === 'leave' ? (side(game, settled({ ...worth, ...found })) > 0 ? 1 : 0) : turned ? 0 : -1;
  const turnedOver = way === 0 ? '' : yield* sayTurnedOver(game, session, x, way);
  return turnedOver ? { ...found, turnedOver } : found;
}
/** What is to be done about a habit that does harm, is worn or has been complained of, among these `habits`. `left` are those that it is left out of: those of them that are not to rest themselves. With `family` nobody asks for more than whether its child knows better. */
export function* wordFor(game: Game, session: Session, habits: readonly Habit[], x: Habit, worth: Worth, left = habits, family = false): Generator<void, Found> {
  const { life } = session;
  const child = itsChild(life, x);
  const ways: Way[] = [...(child ? [child] : []), ...(family ? [] : othersLike(game, life, { id: x.id, name: x.name, when: x.when, ifs: x.ifs, dos: x.dos }))];
  // What stands in the way of a wish is changed or laid to rest for that, and it is said what else that costs.
  if (worth.wish && worth.wish.way < 0) {
    const [gone, other] = [yield* wishBetween(game, session, { life: tonight(game, session), habits: left }, { life: tonight(game, session), habits: without(left, x.id) }), yield* betterWay(game, session, habits, x, ways, true)];
    const rest = gone && gone.way > 0 && !(yield* isDenied(game, session, left, without(left, x.id), gone)) ? gone : undefined;
    const costsOf = (was: readonly Habit[], now: readonly Habit[]) => -onAverage(gainsOf(nightAhead(session), { life: tonight(game, session), habits: was }, { life: tonight(game, session), habits: now }));
    return other && other.by >= (rest?.by ?? 0) ? { word: 'change', ahead: true, ...other, costs: costsOf(habits, withDraft({ ...life, habits: [...habits] }, other.way.draft)) } : rest ? { word: 'rest', ahead: true, by: rest.by, gains: rest, costs: costsOf(left, without(left, x.id)) } : { word: 'leave', over: true };
  }
  const rests = doesHarm(worth) ? yield* isSure(game, session, left, without(left, x.id)) : undefined;
  const better = yield* betterWay(game, session, habits, x, ways);
  if (better && better.by > (rests?.by ?? 0)) {
    const { was } = session.tried?.[x.id] ?? {};
    // Whoever is told to have it as they had it before wants to know what has changed.
    const had = session.left?.habits.find((y) => y.id === x.id);
    const then = was && isSameCards(was, better.way.draft) && had && !isSameCards(had, was) ? yield* onLastEve(game, session, habits, withDraft({ ...life, habits: [...habits] }, better.way.draft)) : undefined;
    return { word: 'change', ahead: true, ...better, ...(then !== undefined && { turned: { then, now: better.by } }) };
  }
  if (rests) return { word: 'rest', ahead: true, by: rests.by };
  if (!doesHarm(worth)) return { word: 'leave' };
  // Four nights have spoken against it, and those after them have not, or those of the evening before. Then it was chance, unless it is left for the sake of something that somebody minds.
  const eve = tonight(game, session);
  yield* liveOthers(game, nightAhead(session), [{ life: eve, habits }, { life: eve, habits: without(habits, x.id) }], SURE);
  const odds = asTold(life, knownOdds(nightAhead(session), { life: eve, habits: without(habits, x.id) }, { life: eve, habits }, SURE)!);
  if (odds.better >= 0) return { word: 'leave', odds };
  const next = -(yield* onNextEve(game, session, habits, without(habits, x.id)));
  if (next >= ACT) return { word: 'leave', odds: NOTHING, soon: { now: odds.by, next } };
  const then = yield* onLastEve(game, session, without(habits, x.id), habits);
  if (isWorth(-odds.by, then === undefined ? undefined : -then)) return { word: 'leave', odds };
  return { word: 'leave', odds: NOTHING, ...(then! >= ACT && { turned: { then: then!, now: odds.by } }) };
}

export const isSameCards = (a: Pick<Habit, 'when' | 'ifs' | 'dos'>, b: Pick<Habit, 'when' | 'ifs' | 'dos'>): boolean => JSON.stringify([a.when, a.ifs, a.dos]) === JSON.stringify([b.when, b.ifs, b.dos]);
/** Whose work is taken back by whom among these `habits`, by their numbers. What each is worth may be known from before another one was changed, and then a night with them is still to be lived. */
export function* clashes(game: Game, session: Session, habits: readonly Habit[]): Generator<void, ReadonlyMap<number, Clash>> {
  const all = new Map<number, Clash>();
  const [eve, seconds]: [Eve, number] = [{ life: tonight(game, session), habits }, nightAhead(session)];
  for (const [id, { n, by, stale }] of yield* liveUndone(game, seconds, eve)) {
    if (stale && stale.n >= (askedOn(seconds, eve, id, 1)?.did ?? 0) * MOSTLY) all.set(id, { ...all.get(id), tired: stale.tale, tiredly: stale.n });
    const who = Object.entries(by).map(([x, m]) => [Number(x), m] as const).sort((a, b) => b[1] - a[1]);
    const times = who.reduce((sum, [, m]) => sum + m, 0);
    if (times < SOME || times <= n * MOSTLY) continue;
    const [other, most] = who[0]!;
    all.set(id, { ...all.get(id), undone: { n, times, by: other, most } });
    all.set(other, { ...all.get(other), undoes: [...(all.get(other)?.undoes ?? []), { id, most }].sort((a, b) => b.most - a.most) });
  }
  return all;
}

/** Whether that is known already of one that rests, if it were awake. */
export const isKnownToHarm = (game: Game, session: Session, x: Habit): boolean => { const worth = courtOf(game, session).worth.get(keyOf(x)); return !!worth && !isUnasked(session, worth) && doesHarm(worth); };

/** What is known of the habits of an evening. What is known of one is there until something else is, also where it is not of now any more: see `ageIn`. */
interface Court {
  worth: Map<string, Worth>;
  /** What is to be done, by habit, and who undoes whose work, and with which habits that was tried. */
  words: Map<string, Found & Clash>;
  tried: string;
  /** Several that wait for the same and are together in the way of what is wanted, by all habits that there were. */
  lots: ReadonlyMap<string, readonly { all: readonly Habit[]; wish: Wished }[]>;
  /** Those that somebody looks into for a reason of their own: see `looksInto`. */
  asked: Set<string>;
  /** What the morning has said that is to be done about one, by its cards and all habits that there were. */
  given: Map<string, Found>;
  /** What comes of waking several at once, by their numbers: what has been said of that stays said for the evening. */
  waking: Map<string, Told>;
  /** What comes of leaving several out at once, by their numbers and all habits that there were. */
  without: Map<string, Without>;
  /** Those of a lot that have to stay while others of it can rest, by all habits that there were. */
  stay: Map<string, ReadonlySet<number>>;
  /** The same by their cards and what was wanted, for whoever lays them to rest and is told of waking them. */
  laid: Map<string, Without>;
  /** The evening in which a number of `worth` or `waking` was found, and the habits that there were. Nobody knows those of a number from the save. */
  from: Map<string, Eve>;
  /** What a number was until it was asked again and came to be clearly another one. */
  was: Map<string, SaidThen>;
  /** Those that are asked again just now. */
  asking: Set<string>;
  /** The one of which it is being found out what is to be done about it. */
  trying?: number | undefined;
}
const courts = new WeakMap<Life, Court>();
/** Those of a session that have been found out while its page is open: any other it has from the save. */
const mine = new WeakSet<Judged>();
/** What is known of this evening, also from before the page was opened. */
function courtOf(game: Game, session: Session): Court {
  const evening = tonight(game, session);
  const known = courts.get(evening);
  if (known) return known;
  const { judged } = session;
  const isOld = ({ odds: { torn, nights = SURE } }: Worth) => !!torn && nights < SURE;
  // One that says of fewer than eight nights that they do not agree is from when nobody asked any more, one that says nothing of what they were written for is from before anybody asked, one that goes by how often something came up from when that was still counted, and one that has what each night came to from when three of four were enough.
  const old = judged && !mine.has(judged) && isEvening(session.life, judged.at) && (judged.worth as [string, Worth][]).every(([, x]) => x.purpose && (isCounted(x.purpose) || !x.purpose.differs) && !('gains' in x) && !isOld(x)) ? judged : undefined;
  // What was known of the evening before this one stands until it has been asked again.
  const [last] = old ? [] : earlier(session).flatMap((x) => courts.get(x) ?? []);
  const told = (old?.words ?? []) as [string, Found][];
  const asked = told.filter(([, { word, ahead }]) => ahead || (word !== 'rest' && word !== 'change'));
  const from = old ? { worth: old.worth as [string, Worth][], words: asked } : last;
  // What is to be done is found out anew for each evening.
  const court: Court = { worth: new Map(from?.worth), words: new Map(from?.words), tried: asked.length < told.length ? '' : old?.tried ?? '', lots: new Map(last?.lots), asked: new Set(), given: new Map(), waking: new Map(), without: new Map(), stay: new Map(), laid: new Map(), from: new Map(last && [...last.from].filter(([key]) => last.worth.has(key))), was: new Map(), asking: new Set() };
  // It is of the same evening for as long as it would have been with the page open.
  if (old) {
    began.set(court, old.at);
    mine.add(old);
  }
  courts.set(evening, court);
  return court;
}
const began = new WeakMap<Court, Tick>();
/** Whether the number that is known of one is not of now, among these habits: nothing where it is, or where none is known. */
export function ageIn(game: Game, session: Session, x: Habit, habits: readonly Habit[] = session.life.habits): Age | undefined {
  const court = courtOf(game, session);
  const worth = court.worth.get(keyOf(x));
  return worth && ageOf(game, session.life, habits, x, worth.of, settledIn(session));
}
/** Whether what is to be done about one may be something else by what has been found out about it. */
const isNews = (was: Worth | undefined, now: Worth): boolean => !was || was.idle !== now.idle || (was.wish?.way ?? 0) !== (now.wish?.way ?? 0) || !isSameNumber(was.odds, now.odds);
/** Takes down what has been found out about one, and what it had been told to be before that. No advice outlives the number that it was given for. */
function takeDown(game: Game, session: Session, habits: readonly Habit[], x: Habit, worth: Worth): void {
  const [court, key, evening] = [courtOf(game, session), keyOf(x), tonight(game, session)];
  const then = toldIn(court, key);
  if (then && !worth.wish && !worth.odds.torn && Math.abs(signed(then.odds) - signed(worth.odds)) >= APART) court.was.set(key, then);
  if (isNews(court.worth.get(key), worth)) {
    court.words.delete(key);
    court.tried = '';
  }
  court.worth.set(key, worth);
  court.from.set(key, { life: evening, habits });
  court.asking.delete(key);
  keep(session, evening, court);
}
/** Has it kept with the life. */
function keep(session: Session, evening: Life, court: Court): void {
  session.judged = { at: began.get(court) ?? evening.now, worth: [...court.worth], words: [...court.words], tried: court.tried };
  mine.add(session.judged);
}
export const keyOf = ({ id, when, ifs, dos }: Pick<Habit, 'id' | 'when' | 'ifs' | 'dos'>): string => JSON.stringify([id, when, ifs, dos]);
/** All habits that are awake, and what is wanted: what is to be done about any of them goes by both. */
const awakeOf = onceFor((habits: readonly Habit[]) => habits.filter((x) => x.on).map(keyOf).join());
export const allOf = ({ life: { habits }, wish }: Pick<Session, 'life' | 'wish'>): string => `${awakeOf(habits)}${wish ? ` ${keyOfWish(wish)}` : ''}`;
/** Has it found out what is to be done about this one, whether or not it does harm: the morning has asked, and nobody is to be told anything else of it. */
const worn = (x: Habit): number => Math.max(0, ...x.wear.map((_, i) => fray(x, i)));

/** Has it found out what is to be done about a habit, whatever it is worth: something else speaks of it already, and is to say the same. */
export function looksInto(game: Game, session: Session, x: Habit): void {
  const court = courtOf(game, session);
  if (court.asked.has(keyOf(x))) return;
  court.asked.add(keyOf(x));
  // Where all has been found out already it is gone through once more, which takes no longer than that one.
  if (!court.words.has(keyOf(x))) court.tried = '';
}
/** Has the page say of one what the morning has just said that is to be done about it, for as long as there are the same habits: whoever goes from there to its cards is told nothing else. What was said first stays said. */
export function advises(game: Game, session: Session, x: Habit, found: Found): void {
  looksInto(game, session, x);
  const [{ given }, key] = [courtOf(game, session), `${keyOf(x)} ${allOf(session)}`];
  if (!given.has(key)) given.set(key, { ...found, ahead: true });
}
const givenTo = (game: Game, session: Session, x: Habit): Found | undefined => courtOf(game, session).given.get(`${keyOf(x)} ${allOf(session)}`);
/** Those of which it takes more nights to say what is to be done: whoever is asked about, the worst, and the one that is worn the most. */
function suspects({ worth, asked }: Court, habits: readonly Habit[]): Habit[] {
  const awake = habits.filter((x) => x.on && !x.nature && worth.has(keyOf(x)));
  const first = awake.filter((x) => asked.has(keyOf(x)));
  const harm = awake.filter((x) => !first.includes(x) && doesHarm(worth.get(keyOf(x))!)).sort((a, b) => weightOf(worth.get(keyOf(a))!) - weightOf(worth.get(keyOf(b))!)).slice(0, FEW);
  const old = awake.filter((x) => worn(x) > 0 && !first.includes(x) && !harm.includes(x)).sort((a, b) => worn(b) - worn(a)).slice(0, 1);
  return [...first, ...harm, ...old];
}
/** What is known by now of a habit as it is written. */
export function verdictOf(game: Game, session: Session, x: Habit): Verdict | undefined {
  const court = courtOf(game, session);
  const worth = x.on ? court.worth.get(keyOf(x)) : undefined;
  if (!worth || isUnasked(session, worth)) return undefined;
  // Nobody has to wait for the others where it is plain what is to be done.
  const [age, was] = [ageIn(game, session, x), court.was.get(keyOf(x))];
  // An old number has the advice that was given with it, and both look old.
  const given = givenTo(game, session, x);
  const known = court.tried === allOf(session) || !!given || (!!age && court.words.has(keyOf(x)));
  const found = known ? { word: 'leave' as const, ...court.words.get(keyOf(x)), ...given } : { word: x.nature || (worn(x) === 0 && !doesHarm(worth)) ? 'leave' as const : undefined };
  const since = worth.idle && { since: session.since(x) };
  const v = settled({ ...worth, ...found, ...since, ...(age && { age: { ...age, asked: court.asking.has(keyOf(x)) } }), ...(was && !age && !worth.wish && { before: was.odds.better === 0 ? '0' : `${was.odds.better > 0 ? '+' : '−'}${points(was.odds.by)}` }) });
  const why = v.word === 'leave' ? inTheWay(game, session, x) : undefined;
  if (why !== undefined) return { ...v, word: 'redo', why };
  const tale = (v.word === 'leave' || costsSome(v)) && !x.nature ? complaintOf(game, session, x) : undefined;
  if (!tale) return v.word === 'leave' && isWaiting(game, session.life, x, v) ? { ...v, waits: true } : v;
  const like = [...complaintsIn(game, session).values()].filter((t) => isSameKind(t, tale)).length;
  const said = like > 1 ? `It does the same too often for the ${game.pastimes.get(tale.p)!.name}, and so ${like === 2 ? 'does another' : `do ${like - 1} others`}: “${sayTale(tale, game.pastimes)}”` : sayComplaint(game, session, tale);
  return { ...v, like, ...(side(game, v) > 0 ? { blamed: said } : { word: 'redo', why: said, ...(courtOf(game, session).stay.get(allOf(session))?.has(x.id) && { stays: true }) }) };
}
/** Whether one that has nothing to do has done all that there was: it did as it was told the last time, or is only called when nothing has called it for now. */
function isWaiting(game: Game, life: Life, x: Habit, { idle, asked }: Worth): boolean {
  return idle && !x.nature && (x.calls.findLast((c) => c.by === undefined && !c.asked)?.card === 0 || (lostCards(game, life, x).length > 0 && hasDone(game, life, x)) || (asked === false && (x.done > 0 || x.made >= (lastNight(life)?.from ?? 0))));
}
/** Whether somebody is lost for it that nobody would have to lose, and there is nothing to be said for it: that is no number, and has to be said all the same, and seen to. */
const costsSome = ({ odds, minded, wish }: Pick<Worth, 'odds' | 'minded' | 'wish'>): boolean => !wish && odds.better === 0 && minded.some((x) => x.loss) && !minded.some((x) => x.good);
/** One of which nothing is left has no number and makes no difference: whatever nights are better or worse by with it is not its doing. */
export const settled = (v: Verdict): Verdict => { const x = cleared(v); return x.word === 'leave' && costsSome(x) ? { ...x, word: 'redo' } : x; };
const cleared = ({ over, ...v }: Verdict): Verdict => (over ? cleared({ ...v, wish: undefined }) : v.undone && v.undone.times === v.undone.n ? { ...v, odds: TORN, minded: [], wish: undefined, ...(v.purpose && { purpose: { ...v.purpose, was: v.purpose.now, differs: false } }) } : v);

const complaints = new WeakMap<Life, Pick<Court, 'words' | 'tried'> & { all: ReadonlyMap<number, Tale> }>();
export const isSameKind = (a: Tale, b: Tale): boolean => a.p === b.p && a.kind === b.kind;
/**
 * What places have to say against habits that have done the same too often (`stale`), by the number of each. It has been told since the last evening, and holds for as long as the habit is written as it was then: it is over where that came to
 * nothing and the last time it did anything went well again. Once a place has said so of any of them, all others of which it says the same on nights like this one are among them: nobody has to lay one to rest to hear of the next.
 */
export function complaintsIn(game: Game, session: Session): ReadonlyMap<number, Tale> {
  const { life } = session;
  const { words, tried } = courtOf(game, session);
  const known = complaints.get(life);
  if (known?.words === words && known.tried === tried) return known.all;
  const isTried = tried === allOf(session);
  const night = lastNight(life);
  const tales = [...[night, life.story].flatMap((story) => (story ? happenedIn(game.pastimes, life, story).flat().map(({ t }) => t) : [])), ...life.lately]
    .filter((t) => t.h > 0 && t.at >= (night?.from ?? 0) && game.pastimes.get(t.p)?.tales[t.kind]?.stale).sort((a, b) => a.at - b.at);
  const holds = (t: Tale): boolean => {
    const x = life.habits.find((y) => y.id === t.h);
    const last = x?.calls.findLast((c) => c.by === undefined && !c.asked && (c.card === 0 || c.card > x.ifs.length));
    return !!x?.on && !x.nature && t.at >= x.made && !(t.card > x.ifs.length && last?.card === 0);
  };
  const all = new Map<number, Tale>();
  if (isTried && tales.length > 0) for (const x of life.habits) {
    const tired = x.on && !x.nature ? words.get(keyOf(x))?.tired : undefined;
    if (tired && tales.some((t) => isSameKind(t, tired))) all.set(x.id, tired);
  }
  // What has been told of one is said of it in those words.
  for (const t of tales) if (holds(t)) all.set(t.h, t);
  complaints.set(life, { words, tried, all });
  return all;
}
export const complaintOf = (game: Game, session: Session, { id }: Pick<Habit, 'id'>): Tale | undefined => complaintsIn(game, session).get(id);
const sayComplaint = (game: Game, { life }: Pick<Session, 'life'>, tale: Tale): string => `The ${game.pastimes.get(tale.p)!.name} ${tale.at > life.now ? 'would complain of it on a night like this one' : 'has complained of it'}: “${sayTale(tale, game.pastimes)}”`;
/** What a place has said against one, for as long as it is not known what is to be done about it: nobody has to wait for all the others to hear of that. Of several of which it says the same the first is enough. */
export function complainedOf(game: Game, session: Session, x: Habit): string {
  const { habits } = session.life;
  // It may have done something since the page was laid out.
  const now = allJudged(game, session) ? undefined : habits.find((y) => y.id === x.id);
  const tale = now && complaintOf(game, session, now);
  return tale && !isSaidBefore(game, session, now, habits) ? sayComplaint(game, session, tale) : '';
}
/** Whether it goes on about something that is not there, and not only because its occasion is over: see `hasDone`. One that does something on nights like this one has its occasion still to come. */
export const isAstray = (game: Game, session: Session, x: Habit): boolean =>
  lostCards(game, session.life, x).length > 0 && !hasDone(game, session.life, x) && courtOf(game, session).worth.get(keyOf(x))?.idle !== false;
/** Whether what its place has to say of a habit is said already of an earlier one in a list of these. */
export function isSaidBefore(game: Game, session: Session, x: Habit, all: readonly Habit[]): boolean {
  const told = complaintsIn(game, session);
  const mine = told.get(x.id);
  return !!mine && all.find((y) => { const t = told.get(y.id); return !!t && isSameKind(t, mine); }) !== x;
}
/** What of a habit is not there any more, by the life in which it was looked for: that is asked of all of them each time that one more is known. */
const gone = new WeakMap<Life, Map<Habit, string>>();
/** Why there is something to do about a habit that does no harm: it goes on about something that is gone, or has been called again and again and never did anything. */
function inTheWay(game: Game, session: Session, x: Habit): string | undefined {
  const { life } = session;
  if (x.nature || !athome(life, x)) return undefined;
  const known = gone.get(life) ?? gone.set(life, new Map()).get(life)!;
  let lost = known.get(x);
  if (lost === undefined) known.set(x, (lost = isAstray(game, session, x) ? sayLost(game, life, x) : ''));
  return lost || (inVain(life, x, session) ? `It was ${sayInVain(session, x)}.` : undefined);
}
/** Whether it is known of all of them. */
export const allJudged = (game: Game, session: Session): boolean => courtOf(game, session).tried === allOf(session);
/** Of how many of them it is known what they are worth. */
export const judgedSoFar = (game: Game, session: Session): number => session.life.habits.filter((x) => { const worth = x.on && courtOf(game, session).worth.get(keyOf(x)); return worth && !isUnasked(session, worth); }).length;

/** Whether there is anything to find out about one: it is not known, or not of now, and somebody `sees` it. */
function isDue(game: Game, session: Session, x: Habit, sees: (x: Habit) => boolean): boolean {
  if (!x.on) return false;
  const known = courtOf(game, session).worth.get(keyOf(x));
  if (!known) return true;
  const age = ageIn(game, session, x);
  // What is to be done goes by those that do harm, wherever on the page they are.
  return !!age && (!!age.over || isKnownToHarm(game, session, x) || sees(x));
}
/** Whether there is anything to find out: any of them is not of now that somebody sees, or it is not known what is to be done. */
export const isAnyDue = (game: Game, session: Session, sees: (x: Habit) => boolean): boolean => !allJudged(game, session) || session.life.habits.some((x) => isDue(game, session, x, sees));
/** Finds out what each of them is worth, those that somebody `sees` and those of the page `own` first, and what is to be done. `tell` hears of each, and of nobody once all of it is known. A number that is not of now is only asked again where somebody sees it: one change makes all of a place old.
 * Where the evening gives way to another one meanwhile, or others are awake, it begins again for what there is now, so whoever has begun it always hears that it is over. */
export function* judgeAll(game: Game, session: Session, tell: (x?: Habit) => void, own?: string, sees: (x: Habit) => boolean = () => true): Generator<void, void> {
  while (!(yield* judgeThese(game, session, tell, own, sees)));
  tell();
}
/** The same for one evening and those that are awake in it. Says whether it has come to its end: nothing where either is another one by now. */
function* judgeThese(game: Game, session: Session, tell: (x: Habit) => void, own: string | undefined, sees: (x: Habit) => boolean): Generator<void, boolean> {
  const { habits } = session.life;
  // Of a few each has all of it said beside it.
  const many = habits.length >= MANY;
  const [evening, court, all] = [tonight(game, session), courtOf(game, session), allOf(session)];
  /** Whether that evening has given way to another one meanwhile, or others are awake: what is still found out is of neither. */
  const isOver = (): boolean => tonight(game, session) !== evening || allOf(session) !== all;
  // One that had nothing to do is asked once more for whoever opens the page, and not each minute that they are on it.
  const due = new Set(habits.filter((x) => isDue(game, session, x, sees) || (x.on && isStale(session, court.worth.get(keyOf(x))))));
  court.asking.clear();
  court.trying = undefined;
  const asBefore = function* (): Generator<void, boolean> {
    if (!session.wish || court.lots.has(all)) return true;
    const lots = yield* inTheirWay(game, session);
    if (isOver()) return false;
    court.lots = new Map([[all, lots]]);
    return true;
  };
  if (court.tried === all && due.size === 0) return yield* asBefore();
  yield* liveOthers(game, nightAhead(session), [{ life: evening, habits }]);
  // Those that something is wrong with come first, then those that somebody is waiting to hear of.
  const near = (x: Habit) => (complaintOf(game, session, x) || isKnownToHarm(game, session, x) ? 8 : 0) + (sees(x) ? 4 : 0) + (placeOf(x) === session.wish?.p ? 2 : 0) + (placeOf(x) === own ? 1 : 0);
  let news = court.tried !== all;
  yield* abreast(habits.filter((y) => y.on).map((x) => ({ x, at: near(x) })).sort((a, b) => b.at - a.at).map(function* ({ x }): Generator<void, void> {
    const [key, known] = [keyOf(x), court.worth.get(keyOf(x))];
    if (isOver()) return;
    if (due.has(x)) {
      if (known) {
        court.asking.add(key);
        tell(x);
      }
      const anew = known && !isStale(session, known) ? yield* renewed(game, session, habits, x, known, many) : yield* worthOf(game, session, habits, x.id, many);
      if (isOver()) return;
      news ||= isNews(known, anew);
      takeDown(game, session, habits, x, anew);
    // Of another evening than this one, or beside others, it is told as what it was then.
    } else if ((court.from.get(key)?.life ?? evening) === evening && !ageIn(game, session, x) && isOutdated(game, session, habits, x, known!)) {
      court.worth.set(key, yield* recounted(game, session, habits, x, known!, many));
      keep(session, evening, court);
    }
    yield* wantedOf(game, session, habits, x, court);
    tell(x);
  }));
  if (isOver()) return false;
  // What is to be done about any of them goes by numbers that are what they were.
  if (!news) return yield* asBefore();
  const words: Court['words'] = new Map();
  // Several that do harm one by one may be making up for each other: each is left out of what is left without those before it.
  let left: readonly Habit[] = habits;
  for (const x of suspects(court, habits)) {
    if (isOver()) return false;
    court.trying = x.id;
    tell(x);
    const worth = court.worth.get(keyOf(x))!;
    const found = yield* beside(game, session, x, worth, givenTo(game, session, x) ?? (yield* wordFor(game, session, habits, x, worth, left)));
    words.set(keyOf(x), found);
    if (found.word === 'rest') left = without(left, x.id);
  }
  // Whoever has a child that knows better hears of that, and of no other child.
  for (const x of habits) if (x.on && !words.has(keyOf(x)) && itsChild(session.life, x) && !court.worth.get(keyOf(x))?.idle) {
    court.trying = x.id;
    tell(x);
    words.set(keyOf(x), yield* wordFor(game, session, habits, x, court.worth.get(keyOf(x))!, left, true));
  }
  court.trying = undefined;
  // Whoever has kept one that was to rest reads of it as well that it is another one now.
  for (const x of habits) if (x.on && !words.has(keyOf(x)) && session.foretold?.[x.id]?.side === -1) words.set(keyOf(x), yield* beside(game, session, x, court.worth.get(keyOf(x))!, { word: 'leave' }));
  const clash = yield* clashes(game, session, habits);
  for (const x of habits) if (clash.has(x.id)) words.set(keyOf(x), { word: 'leave', ...words.get(keyOf(x)), ...clash.get(x.id) });
  const lots = yield* inTheirWay(game, session);
  if (isOver()) return false;
  [court.words, court.tried, court.lots] = [words, all, new Map([[all, lots]])];
  keep(session, evening, court);
  return true;
}
/** Lives the first of the nights that `judgeAll` asks for in any case, and takes no note of what they come to: who is judged first, and for whom, is for its callers. */
export function* livesAhead(game: Game, session: Session): Generator<void, void> {
  const [life, { habits }, seconds] = [tonight(game, session), session.life, nightAhead(session)];
  const now: Eve = { life, habits };
  yield* liveOthers(game, seconds, [now]);
  yield* liveOthers(game, seconds, [now, ...habits.filter((x) => x.on && !isMostlyIdle(seconds, now, x.id)).map((x): Eve => ({ life, habits: without(habits, x.id) }))], SAME);
}
/** Of one that is known already, what it does for something that is only wanted since, or not any more. Its number stays. */
function* wantedOf(game: Game, session: Session, habits: readonly Habit[], x: Habit, court: Court): Generator<void, void> {
  const known = court.worth.get(keyOf(x))!;
  if (!isUnasked(session, known)) return;
  court.worth.set(keyOf(x), { ...known, ...(yield* worthForWish(game, session, habits, x.id, known.idle)) });
  keep(session, tonight(game, session), court);
}
/** Those that are together in the way of what is wanted, the worst first. A page that has been opened again has them only once it has gone through them again. */
export const lotsInTheWay = (game: Game, session: Session): readonly { all: readonly Habit[]; wish: Wished }[] => courtOf(game, session).lots.get(allOf(session)) ?? [];
/** Seconds after which one that had nothing to do is asked again: somebody may have said or promised just what it waits for. */
const ASKED = 60;
const isStale = ({ life }: Pick<Session, 'life'>, worth: Worth | undefined): boolean => !!worth?.idle && life.now - (worth.at ?? 0) > ASKED;
/** What a habit is worth as it is written, for whoever looks at it alone. Its number stays for as long as it is of now, and what is found out is kept: once it is theirs the list says the same. */
export function* judgeOne(game: Game, session: Session, habits: readonly Habit[], x: Habit): Generator<void, Worth> {
  const court = courtOf(game, session);
  const known = court.worth.get(keyOf(x));
  // What was found out for the list alone may be of fewer nights than there are to be seen.
  const age = ageIn(game, session, x, habits);
  const is = known && !age && !isStale(session, known) && (known.idle || known.odds.nights) ? known : undefined;
  if (is) yield* liveOthers(game, nightAhead(session), [{ life: tonight(game, session), habits }]);
  if (is && !is.purpose?.half && !isOutdated(game, session, habits, x, is)) {
    yield* wantedOf(game, session, habits, x, court);
    return court.worth.get(keyOf(x))!;
  }
  if (is) {
    const worth = yield* recounted(game, session, habits, x, is);
    court.worth.set(keyOf(x), worth);
    keep(session, tonight(game, session), court);
    return worth;
  }
  if (age) court.asking.add(keyOf(x));
  const worth = known && age && !isStale(session, known) && known.odds.nights ? yield* renewed(game, session, habits, x, known) : yield* worthOf(game, session, habits, x.id);
  takeDown(game, session, habits, x, worth);
  return worth;
}
/** The same with what is to be done about it: what does harm is tried here as it is in the list. `tell` hears of it once it is known how much that is. */
export function* judgeWhole(game: Game, session: Session, habits: readonly Habit[], x: Habit, tell: (v: Verdict) => void = () => {}): Generator<void, Verdict> {
  const worth = yield* judgeOne(game, session, habits, x);
  tell(worth);
  return settled({ ...worth, ...(yield* clashes(game, session, habits)).get(x.id), ...(yield* beside(game, session, x, worth, givenTo(game, session, x) ?? (doesHarm(worth) ? yield* wordFor(game, session, habits, x, worth) : { word: 'leave' }))) });
}
/** What has been said of each habit this evening, as it is written now, for the morning after: whoever is told something else then is told why, and what a change was to come to stands beside what came of it. */
export function foretoldIn(game: Game, { life, judged }: Pick<Session, 'life' | 'judged'>): Readonly<Record<string, Foretold>> {
  if (!judged || judged.at < (lastNight(life)?.to ?? 0)) return {};
  const [worths, words] = [new Map(judged.worth as [string, Worth][]), new Map(judged.words as [string, Found][])];
  return Object.fromEntries(life.habits.flatMap((x): [string, Foretold][] => {
    const worth = x.on ? worths.get(keyOf(x)) : undefined;
    if (!worth) return [];
    const v = settled({ ...worth, word: 'leave', ...words.get(keyOf(x)) });
    // One that does harm and that nothing was to be done about was not to rest.
    const way = v.word === 'rest' ? -1 : v.word === 'leave' && side(game, v) > 0 ? 1 : 0;
    const clear = v.purpose?.differs && isCounted(v.purpose) ? asClearly(game, v.purpose) : undefined;
    return way === 0 && !clear ? [] : [[String(x.id), { side: way, ...(clear && { clear }) }]];
  }));
}
/** By its number: whoever was named a while ago has done something since, and is no longer the very same object. */
const isAmong = (all: readonly Pick<Habit, 'id'>[], { id }: Pick<Habit, 'id'>): boolean => all.some((x) => x.id === id);
const wakingOf = ({ wish }: Pick<Session, 'wish'>, all: readonly Habit[]): string => `${all.map(keyOf).join()} ${keyOfWish(wish)}`;
/** What had been said of a habit, or of waking several, in an evening before this one since the last night: the number, and the habits that there were then, where that is known. */
export interface SaidThen {
  odds: Odds;
  from?: Eve;
}
/** That number of a habit, or of several to wake, as it was told of in one evening. */
function toldIn(court: Court | undefined, key: string): SaidThen | undefined {
  const [worth, from] = [court?.worth.get(key), court?.from.get(key)];
  // What was said for a wish had another number than this one.
  if (worth?.wish) return undefined;
  const odds = worth?.odds ?? court?.waking.get(key);
  // Nor has harm been told of that nothing is to be done about.
  if (!odds || ('wish' in odds && odds.wish) || (worth && odds.better < 0 && !['rest', 'change'].includes(court!.words.get(key)?.word ?? ''))) return undefined;
  return { odds, ...(from && { from }) };
}
export function saidThen(game: Game, session: Session, of: Habit | readonly Habit[]): SaidThen | undefined {
  const key = 'id' in of ? keyOf(of) : wakingOf(session, of);
  const was = courtOf(game, session).was.get(key);
  if (was) return was;
  for (const eve of earlier(session)) {
    const told = toldIn(courts.get(eve), key);
    if (told) return told;
  }
  return undefined;
}
/**
 * What comes of waking what somebody has laid to rest, where four nights speak for it. They were laid to rest because it came to the same on some evening, and on the next one four nights go one way by chance as often as not: so it takes what it takes to tell somebody to lay
 * one to rest, eight nights and the evening before, or it makes no odds.
 */
export function* ifSure(game: Game, session: Session, was: readonly Habit[], now: readonly Habit[], odds: Told): Generator<void, Told> {
  return { ...((yield* isSure(game, session, was, now)) ?? { ...NOTHING, nights: SURE }), wish: odds.wish };
}
/** What comes of waking these all at once. It stays said for the evening, whatever is changed beside them, like the number of a habit. */
export function* ifAwake(game: Game, session: Session, all: readonly Habit[]): Generator<void, Told> {
  const [{ life }, { waking, from }] = [session, courtOf(game, session)];
  const key = wakingOf(session, all);
  const known = waking.get(key);
  if (known) return known;
  // Whoever was told what comes of leaving them out has been told this as well.
  const told = courtOf(game, session).laid.get(cardsOf(session, all));
  if (told) return { ...opposite(told.odds), wish: told.wish };
  const eve = tonight(game, session);
  const both: [Eve, Eve] = [{ life: eve, habits: life.habits }, { life: eve, habits: life.habits.map((x) => (isAmong(all, x) ? { ...x, on: true } : x)) }];
  let odds: Told = { ...asTold(life, yield* oddsBetween(game, nightAhead(session), ...both)), wish: yield* wishBetween(game, session, ...both) };
  if (!odds.wish && odds.better > 0) odds = yield* ifSure(game, session, both[0].habits, both[1].habits, odds);
  waking.set(key, odds);
  from.set(key, { life: eve, habits: life.habits });
  return odds;
}
/** What nights are without several at once. */
export interface Without {
  odds: Odds;
  /** What there is less of without them that somebody minds more than any number. */
  lost: readonly Minded[];
  minded: readonly Minded[];
  /** What they do together for what is wanted. */
  wish?: Wished | undefined;
  /** By how much, of 1000, nights of the evening before the last night or of the one after the next morning are worse without them, where that is worth a word, and 0 where neither is. Undefined where nobody has asked. */
  others?: number;
  /** Where all of them had better not rest: those that can, together, by their numbers, or none. Undefined where nobody has looked for them. */
  part?: readonly number[];
}
const keyOfAll = (session: Session, all: readonly Habit[]): string => `${all.map(({ id }) => id).join()} ${allOf(session)}`;
const cardsOf = ({ wish }: Pick<Session, 'wish'>, all: readonly Habit[]): string => `${all.map(keyOf).sort().join()} ${keyOfWish(wish)}`;
const turned = <T extends { by: number; changes: Odds['changes'] }>(x: T): T => ({ ...x, by: -x.by, changes: x.changes.map((y) => ({ ...y, by: -y.by })) });
/** The same nights held the other way round. */
export const opposite = (odds: Odds): Odds => ({ ...turned(odds), better: odds.better === 0 ? 0 : odds.better > 0 ? -1 : 1, ...(odds.split && { split: { better: turned(odds.split.worse), worse: turned(odds.split.better) } }) });
export const knownWithout = (game: Game, session: Session, all: readonly Habit[]): Without | undefined => courtOf(game, session).without.get(keyOfAll(session, all));
/** Whether they had better not be left out all together, whatever is to be said of each: also where nights do not agree, and more of them are worse for it than better. */
export const harms = (x: Without | undefined): boolean => !!x && (!!x.others || (x.wish ? x.wish.way > 0 : x.odds.better < 0 || x.lost.length > 0 || (!!x.odds.split && x.odds.split.worse.n > x.odds.split.better.n)));
/** Whether nobody has to ask any more before it is said whether all of them can rest. */
export const isSettled = (x: Without | undefined): boolean => !!x && (harms(x) ? x.part : x.others) !== undefined;
/** Those of which nothing comes because others undo it, as far as all of them can be left out together: where they cannot, those of which nothing at all is left, and where they cannot either nobody brings it up. */
export function sparedOnes(game: Game, session: Session, verdict: (x: Habit) => Verdict | undefined): Habit[] {
  const all = undoneOnes(game, session.life.habits.filter((x) => x.on && !x.nature), verdict);
  const none = all.filter((x) => { const { undone } = verdict(x)!; return undone!.times === undone!.n; });
  return [all, none].find((some) => !harms(knownWithout(game, session, some))) ?? [];
}
/** Leaves all of them out of nights like this one. */
export function* ifWithout(game: Game, session: Session, all: readonly Habit[]): Generator<void, Without> {
  const known = knownWithout(game, session, all);
  if (known) return known;
  const { life } = session;
  const [eve, seconds] = [tonight(game, session), nightAhead(session)];
  const [without, has]: [Eve, Eve] = [{ life: eve, habits: life.habits.filter((x) => !isAmong(all, x)) }, { life: eve, habits: life.habits }];
  const odds = asTold(life, yield* oddsBetween(game, seconds, has, without));
  const minded = mindedOf(game, life, seconds, without, has);
  const found = { odds, minded, lost: minded.filter((x) => x.good), wish: yield* wishBetween(game, session, without, has) };
  courtOf(game, session).without.set(keyOfAll(session, all), found);
  courtOf(game, session).laid.set(cardsOf(session, all), found);
  return found;
}
/**
 * The same for whoever is told that all of them can rest: that takes what it takes to say so of one. Of four such lots that could all rest on five evenings in a row three were missed the next morning, by 3 to 12, since what a place is tired of tonight it listens to again tomorrow.
 * Where they cannot all rest it is looked for which of them can (`part`), unless nobody would go by that (`whole`).
 */
export function* ifLaid(game: Game, session: Session, all: readonly Habit[], whole = false): Generator<void, Without> {
  const known = yield* ifWithout(game, session, all);
  if (isSettled(known)) return known;
  const { life } = session;
  const [court, left] = [courtOf(game, session), (some: readonly Habit[]) => life.habits.filter((x) => !isAmong(some, x))];
  const keep = (some: readonly Habit[], more: Partial<Without>): Without => { const found = { ...knownWithout(game, session, some)!, ...more }; court.without.set(keyOfAll(session, some), found); return found; };
  const last = lastEve(session);
  const evenings: Life[] = last ? [last] : [];
  /** By how much an evening is worse without some of them, or 0 where that is not worth a word. */
  const costs = function* (some: readonly Habit[], eve: Life, least = ACT): Generator<void, number> { const by = -(yield* onEve(game, session, eve, life.habits, left(some))); return by >= least ? by : 0; };
  let others = 0;
  const against: Life[] = [];
  if (!harms(known)) {
    if (known.wish) others = (yield* isDenied(game, session, life.habits, left(all), { ...known.wish, way: known.wish.way < 0 ? 1 : -1 })) ? ACT : 0;
    else {
      evenings.push(yield* nextEve(game, session, left(all)));
      for (const eve of evenings) { const by = yield* costs(all, eve); others = Math.max(others, by); if (by > 0) against.push(eve); }
    }
    if (others === 0) return keep(all, { others });
  }
  if (whole || known.wish) return keep(all, { others, part: [] });
  if (against.length === 0) evenings.push(yield* nextEve(game, session, left(all)));
  // Those that are missed at all on an evening that speaks against all of them: of eleven seven made no difference whatever on eight such nights. Where none is missed by itself several do the same work, and one half of them has to do it.
  const missed = new Set<Habit>();
  for (const eve of against) yield* abreast(all.filter((x) => !missed.has(x)).map(function* (x): Generator<void, void> { if ((yield* costs([x], eve, MOVED)) > 0) missed.add(x); }));
  const can = all.filter((x) => !missed.has(x));
  let part: readonly Habit[] = [];
  for (const some of missed.size > 0 ? [can] : [can.slice(0, can.length >> 1), can.slice(can.length >> 1)]) {
    if (some.length < 2 || harms(yield* ifWithout(game, session, some))) continue;
    let by = 0;
    for (const eve of evenings) if (by === 0) by = yield* costs(some, eve);
    if (by > 0) continue;
    keep(some, { others: 0 });
    part = some;
    break;
  }
  if (part.length > 0) court.stay.set(allOf(session), new Set([...court.stay.get(allOf(session)) ?? [], ...all.flatMap((x) => (isAmong(part, x) ? [] : [x.id]))]));
  return keep(all, { others, part: part.map((x) => x.id) });
}
/** Those that something is to be done about, whichever does the most harm first, and those that never did anything after all that do some. */
export const toDo = (habits: readonly Habit[], verdict: (x: Habit) => Verdict | undefined): Habit[] => habits.flatMap((x) => { const v = verdict(x); return v?.word === undefined || v.word === 'leave' ? [] : [{ x, by: v.minded.some((y) => y.loss) ? -2 * FIRST : v.word === 'redo' ? 0 : weightOf(v) }]; })
  .sort((a, b) => a.by - b.by).map(({ x }) => x);
/** How often one that has nothing to do on nights like this one has done something since the last evening, or, where nobody knows that, ever. */
const doneBy = ({ done }: Pick<Habit, 'done'>, { since }: Pick<Verdict, 'since'>): number => since ?? done;
/** Those that do nothing on nights like this one, and that nothing else is to be done about: they take up room, and that is all. Whoever has done something since the last evening is none of them, nor is one whose occasion is over. */
export const idleOnes = (habits: readonly Habit[], verdict: (x: Habit) => Verdict | undefined): Habit[] => habits.filter((x) => { const v = x.nature ? undefined : verdict(x); return v?.word === 'leave' && v.idle && !v.waits && doneBy(x, v) === 0; });

/** The number of a habit: what it does good by, or harm where that is worth doing something about. Of any other harm nobody is told. Where it does something for what is wanted, or against it, it is so many more of that, or fewer. */
export const numberOf = (game: Pick<Game, 'pastimes'>, { odds, word, wish }: Pick<Verdict, 'odds' | 'word' | 'wish'>): string => (wish ? numberOfWish(game, wish) : odds.better > 0 ? `+${points(odds.by)}` : doesHarm({ odds }) && (word === 'rest' || word === 'change') ? `−${points(odds.by)}` : '');

/** The same number with what it counts, where nothing else says that: “9 fewer days without bread”, “Better by 7: more light”. Where more is said `beside` it that says in what. */
export function sayNumber(game: Game, x: Pick<Habit, 'when' | 'dos'>, v: Pick<Verdict, 'odds' | 'word' | 'wish'>, beside = true): string {
  const number = numberOf(game, v);
  const [what] = beside ? [] : sayFor(game, v.odds.changes, v.odds.better, placeOf(x), 1);
  return !number ? '' : v.wish ? `${capital(sayMuch(game, v.wish))}.` : `${number.startsWith('−') ? 'Worse' : 'Better'} by ${number.slice(1)}${what ? `: ${what}` : ''}.`;
}

/** Whether that number is one that speaks against it. */
export const isBad = (v: Pick<Verdict, 'odds' | 'word' | 'wish'>): boolean => (v.wish ? v.wish.way < 0 : v.odds.better < 0 && doesHarm(v) && (v.word === 'rest' || v.word === 'change'));

/** The card that is to be changed, and into what. */
function sayWay(game: Game, life: Life, x: Habit, { at, draft, child }: Way): string {
  const [old, now] = [at < 0 ? '' : sayCard(game, life, x, at), sayCard(game, life, draft, at < 0 ? draft.ifs.length : at)];
  const [more, less] = [at < 0, draft.ifs.length < x.ifs.length];
  const twin = child ? undefined : twinOf(life, draft);
  if (twin) return quoted(`Wake “${nameIn(game, life, twin)}” in its place: it ${less ? `does without “${old}”` : `has “${now}”`}`);
  return quoted(child ? `Let its child have its way: ${more ? `it adds “${now}”` : less ? `it does without “${old}”` : `“${now}”, and not “${old}”`}` : more ? `Add “${now}”` : less ? `Throw away “${old}”` : `Change “${old}” to “${now}”`);
}
/** What the nights that go this `way` have of their own: what is better on the ones and worse on the others tells nobody anything but that. */
export function changesOn({ better, worse }: NonNullable<Odds['split']>, way: 1 | -1): Side['changes'] {
  const [mine, others] = way > 0 ? [better, worse] : [worse, better];
  return mine.changes.filter((c) => c.by * way > 0 && !others.changes.some((d) => d.p === c.p && d.key === c.key && d.by * way < 0));
}
/** On how many nights it does good, and in what, and on how many harm: whoever writes the next version knows what to go for and what to spare. Which nights those are is chance, and nobody is told that they could be told apart, nor by how much each lot goes. */
export function saySplit(game: Game, { split, nights = 0 }: Pick<Odds, 'split' | 'nights'>, p?: string, who = 'with it'): string {
  const { better, worse } = split!;
  const [good, bad] = [{ ...better, changes: changesOn(split!, 1) }, { ...worse, changes: changesOn(split!, -1) }];
  const what = (x: Side, way: 1 | -1) => { const all = sayFor(game, x.changes, way, p, 2); return all.length > 0 ? `: ${listed(all)}` : ''; };
  const is = (n: number) => (n === 1 ? 'is' : 'are');
  // What there is more of has the first word: nobody is told that something can stay as it is and then that it would be better otherwise.
  const both = [{ x: good, way: 1, how: 'better' }, { x: bad, way: -1, how: 'worse' }] as const;
  const [{ x: a, way, how }, { x: b, way: against, how: other }] = bad.n > good.n ? [both[1], both[0]] : both;
  const first = `${a.n} of ${nights} nights ${is(a.n)} ${how} ${who}`;
  return b.n === 0 ? `${first}, and none ${other}${what(a, way)}.` : `${first}${what(a, way)}, and ${b.n} ${is(b.n)} ${other}${what(b, against)}.`;
}
/** Fewer times a night is too seldom for anybody to see what comes of it. */
const SELDOM = 5;
/** What stands in the way of a habit of which little comes: another one is quicker, a card holds it back, it hardly ever has anything to do, or it does what it does and that is all. It goes on from “Most nights come to the same without it”. */
export function sayHinder(game: Game, life: Life, x: Pick<Habit, 'when' | 'ifs' | 'dos'>, { asked, did, nights, held, first }: AskedOn): string {
  if (asked === 0) return '';
  const each = (n: number) => Math.max(1, Math.round(n / nights));
  const [all, idle] = [each(asked), asked - did];
  const quicker = first && first.n * 2 > idle ? life.habits.find((y) => y.id === first.h) : undefined;
  const card = held && held.card <= x.ifs.length && held.n * 2 > idle ? held : undefined;
  const often = (n: number) => (all === 1 ? 'the one time a night that it is called' : `${each(n) >= all ? 'each' : each(n)} of the ${all} times a night that it is called`);
  if (idle * 2 > asked && quicker) return `: “${nameIn(game, life, quicker)}” is asked before it and leaves it nothing to do, ${often(first!.n)}`;
  if (idle * 2 > asked && card) return `: “${sayCard(game, life, x, card.card)}” holds it back, ${often(card.n)}`;
  if (did === 0) return `: it is called ${times(all)} a night, and does nothing`;
  if (idle * 2 > asked && all > 1) return `: it does something ${did < nights ? 'on some nights only' : `only ${times(each(did))}`}, of the ${all} times a night that it is called`;
  const much = did < nights ? 'less than once' : times(each(did));
  return each(did) < SELDOM ? `: it does something only ${much} a night`.replace('only less', 'less') : `, though it does something ${much} a night`;
}
/** Whether what is in its way most times is that there is nobody and nothing for what it does: why that is so is known once a night has been lived for it. */
export const isAtLoss = ({ ifs }: Pick<Habit, 'ifs'>, { acts, odds, word }: Pick<Verdict, 'acts' | 'odds' | 'word'>): boolean => {
  if (!acts?.held || odds.torn || word !== 'leave') return false;
  const { asked, did, held, first } = acts;
  return (asked - did) * 2 > asked && held.card > ifs.length && held.n * 2 > asked - did && !(first && first.n * 2 > asked - did);
};
/** What else is plainly otherwise because of it, of that which goes this `way`, or whichever that is. What is wanted by now has been asked on more nights, and is told by itself. */
export const sayElse = (game: Game, life: Life, { tells = [], unmet, wanted }: Pick<Verdict, 'tells' | 'unmet' | 'wanted'>, way?: 1 | -1): string =>
  sayTells(game, life, { tells: tells.filter((x) => (way === undefined || x.way === way) && !(wanted && x.of !== undefined && countedBy(subjectIn(wanted)).includes(x.of))), unmet: way === 1 ? undefined : unmet });
/** That it does nothing clear for what is wanted most: whoever has said what they want is told so of every habit. Not where just that has been told as clear: it is asked of more nights than all else, and can come to less on those. */
export function sayNoWish(game: Game, { wanted, wish, idle, purpose, minded, odds }: Pick<Verdict, 'wanted' | 'wish' | 'idle' | 'purpose' | 'minded' | 'odds'>): string {
  if (!wanted || wish || idle) return '';
  const it = subjectIn(wanted);
  const told = [...(purpose?.differs ? countedBy(purpose) : []), ...minded.flatMap((x) => x.of ?? []), ...odds.changes.map((x) => `${x.p}.${x.key}`)];
  return countedBy(it).some((x) => told.includes(x)) ? '' : `${capital(sayWanted(game, it))}: no clear difference.`;
}
/** That nights do not agree about it, where nobody knows how many go which way. */
const EITHER = 'Some nights are better with it, and some worse.';
/** That nothing is to be done about it since the evening before this one says the opposite, or the one after. */
export const sayLater = ({ soon, turned }: Pick<Verdict, 'soon' | 'turned'>): string =>
  (soon ? `Nights like this one are worse with it, by ${points(soon.now)}, and those after the next morning better, by ${points(soon.next)}. That is no reason to change it.`
    : turned ? `Nights like the last one are better with it, by ${points(turned.then)}, and nights like this one worse, by ${points(turned.now)}. That is no reason to change it yet.` : '');
/** Of one that there is nothing to be said for, or against: what became of what it was written for, what else is otherwise because of it, and then what all of that comes to, and what stands in the way of more. */
export function sayNeither(game: Game, life: Life, x: Pick<Habit, 'when' | 'ifs' | 'dos'>, v: Pick<Verdict, 'odds' | 'minded' | 'idle' | 'purpose' | 'called' | 'acts' | 'turned' | 'soon' | 'tells' | 'unmet' | 'wanted'>): string {
  const { odds, idle, purpose, acts, turned, soon } = v;
  if (soon || turned) return sayLater(v);
  const [first, occasion] = [idle ? '' : sayFirst(game, life, purpose), sayOccasion(game, life, x, v)];
  // What only an evening can tell is no matter of nights.
  if (!idle && !odds.torn && purpose && isOfDays(life, purpose)) return `${first} ${occasion}`.trim();
  // There is no good to be said of it here, so whatever somebody minds speaks against it.
  const others = [sayBeside(game, x, { minded: v.minded, odds: NOTHING, purpose }, -1), sayElse(game, life, v)].filter(Boolean).join(' ');
  const how = odds.torn ? (odds.split ? saySplit(game, others ? { ...odds, split: { better: { ...odds.split.better, changes: [] }, worse: { ...odds.split.worse, changes: [] } } } : odds, placeOf(x)) : EITHER)
    : `${first || others ? 'All in all most' : 'Most'} nights come to the same without it${acts && !occasion && !others ? sayHinder(game, life, x, acts) : ''}.`;
  return [first, others, how, occasion].filter(Boolean).join(' ');
}
/** Which way it goes with a habit: there is good to be said of it (1), it does harm (-1), or neither. Fewer of what goes wrong is no good where there is only less left to go wrong. */
export function side(game: Game, { odds, minded, purpose, word, wish }: Pick<Verdict, 'odds' | 'minded' | 'purpose' | 'word' | 'wish'>): -1 | 0 | 1 {
  if (wish) return wish.way;
  if (word === 'rest') return -1;
  if (odds.better > 0 || minded.some((x) => x.good)) return 1;
  return doesHarm({ odds }) || costsSome({ odds, minded }) ? -1 : purpose && helps(game, purpose) > 0 ? 1 : 0;
}
/** Whether there is any good to be said of it. */
export const isGood = (game: Game, v: Pick<Verdict, 'odds' | 'minded' | 'purpose' | 'wish'>): boolean => side(game, v) > 0;
/** So much of what nights are like beside what it is for. It is always said what there is without it, so that nobody has to ask which of the two is meant. With `much` it is said how much that is as well. */
export function sayBeside(game: Game, x: Pick<Habit, 'when' | 'dos'>, { minded, odds, purpose }: Pick<Worth, 'minded' | 'odds' | 'purpose'>, way: 1 | -1, most = 1, much = false): string {
  const told = purpose ? countedBy(purpose) : [];
  // Whoever is lost comes before whoever is not born.
  const mine = minded.filter((y) => y.good === way > 0 && !(y.of && told.includes(y.of))).sort((a, b) => Number(!!b.loss) - Number(!!a.loss)).slice(0, most);
  const often = mine.flatMap((y) => (y.often ? [sayOften(y.often, ' without it')] : []));
  const less = [...mine.flatMap((y) => y.else ?? []), ...sayFor(game, odds.changes.map((c) => ({ ...c, by: -c.by })), -way, placeOf(x), most)];
  const said = less.filter((y, i) => !less.some((z, j) => j < i && y.startsWith(z))).slice(0, most - often.length);
  return [...often, said.length > 0 && `Without it: ${said.join(', ')}${much && odds.better === way ? `, by ${points(odds.by)}` : ''}.`].filter(Boolean).join(' ');
}
/** That most of what it does is taken back, and by whom. In `full` it is said as well where that is only so because the other one is asked later: then another turn is all that it takes. */
export function sayUndone(game: Game, life: Life, id: number, { undone }: Clash, full = false): string {
  if (!undone) return '';
  const { n, times, by, most } = undone;
  const [mine, who] = [id, by].map((y) => life.habits.find((x) => x.id === y));
  const later = full && mine && who && waitsLike(mine, who) && life.habits.indexOf(who) > life.habits.indexOf(mine);
  return `${times === n ? 'All' : 'Most'} of what it does is taken back in the same moment, ${times === n ? '' : `${times} of `}${n} times a night${who ? `, ${most === times ? '' : 'mostly '}by “${nameIn(game, life, who)}”` : ''}.${later ? ' That one is asked after it, and has the last word.' : ''}`;
}
/** What its place would have to say of it on a night like this one, for whoever has not heard it yet: what that is called, and how often, and nothing of how it goes. */
function sayTired(game: Game, { tired, tiredly = 0 }: Clash): string {
  const many = tired && game.pastimes.get(tired.p)?.tales[tired.kind]?.many;
  return many ? `${capital(many)}: ${tiredly} a night.` : '';
}
/** Whom it loses, and nothing else of it. */
const sayLoss = (game: Game, x: Pick<Habit, 'when' | 'dos'>, { minded, purpose }: Pick<Worth, 'minded' | 'purpose'>): string => sayBeside(game, x, { minded: minded.filter((y) => y.loss), odds: NOTHING, purpose }, -1);
/** That it does so to others, for whoever has opened it. */
export function sayUndoes(game: Game, life: Life, { undoes = [] }: Clash): string {
  const [first, ...more] = undoes.flatMap(({ id }) => { const x = life.habits.find((y) => y.id === id); return x ? [`“${nameIn(game, life, x)}”`] : []; });
  return first ? `It takes back most of what ${first} does, in the same moment${more.length > 0 ? `, and so it does with ${more.join(' and ')}` : ''}.` : '';
}
/** Whom somebody wants to see who has read of that, by their numbers. */
export const crossed = ({ undone, undoes = [] }: Clash): number[] => [...new Set([...(undone ? [undone.by] : []), ...undoes.map((x) => x.id)])].slice(0, FEW);
/** Those of which nothing comes because others undo it at once. */
export const undoneOnes = (game: Game, habits: readonly Habit[], verdict: (x: Habit) => Verdict | undefined): Habit[] => habits.filter((x) => { const v = verdict(x); return v?.word === 'leave' && !!v.undone && !isGood(game, v); });
/** What is to be done about one that never did anything. */
export const REDO = 'Rewrite it, or let it rest.';
/** The same of one that had better not rest: see `Verdict.stays`. */
const STAYS = 'Rewrite it. On other nights it may be missed.';
/** Of one that has nothing to do on nights like this one: when it had, and what it waits for, or that it is called and does nothing. That it never does anything is only said where it never has. */
function sayIdly(game: Game, life: Life, x: Habit, v: Verdict): string {
  const [did, at] = [doneBy(x, v), x.calls.findLast((c) => c.card === 0 && c.by === undefined && !c.asked)?.at];
  if (did === 0 && v.asked && v.acts && !isWaiting(game, life, x, v)) return sayNeither(game, life, x, v);
  if (did === 0 && !isWaiting(game, life, x, v)) return `${v.asked === false ? sayOccasion(game, life, x, v) || `Nothing calls it on nights like this one, and ${x.heard === 0 ? (x.before === undefined ? 'nothing ever has' : `nothing has${sinceThen(x)}`) : x.done === 0 ? `it ${sayNever(x)}` : 'it has done nothing since last evening'}.` : `On nights like this one it ${v.asked ? 'is called and ' : ''}${x.done === 0 && !x.before ? 'never does anything' : 'does nothing'}, and only takes up room.`}`;
  const ago = at !== undefined && `${sayTime(life.now - at)} ago`;
  const since = v.since !== undefined && v.since < x.done && lastNight(life) ? ' since last evening' : '';
  const has = x.done === 0 ? (x.heard === 0 ? `Nothing has called it yet${sinceThen(x)}.` : `It has been called ${times(x.heard)}${sinceThen(x)}, and has not done anything yet.`) : ago && (did < 2 || did > x.done) ? `It last did something ${ago}.` : `It has done something ${times(did || x.done)}${did ? since : ''}${ago ? `, the last time ${ago}` : ''}.`;
  const held = v.acts ? sayHinder(game, life, x, v.acts) : '';
  return `It can stay. ${has} ${v.asked ? `On nights like this one it ${held.startsWith(': “') ? `finds nothing to do${held}` : 'is called and finds nothing to do'}.` : sayWaits(game, life, x)}`;
}
/** On how many nights it is so that there is a number: whoever reads one wants to know how sure that is. */
export const saySure = ({ odds: { better, nights = 0 }, wish }: Pick<Worth, 'odds' | 'wish'>): string => (better <= 0 || nights === 0 || wish ? '' : nights < SURE ? `, on each of ${nights} nights tried` : `, going by ${nights} nights`);
/** So much better or worse, all in all. */
const allInAll = ({ odds: { better, by } }: Pick<Worth, 'odds'>): string => `All in all most nights are ${better > 0 ? 'better' : 'worse'} with it, by ${points(by)}.`;
/** That something is done or kept for what is wanted, after the word that says what that is. */
const forWish = (game: Game, { wish }: Pick<Worth, 'wish'>): string => (wish ? `, for ${sayWanted(game, wish)}` : '');
/** The same where it does something for what is wanted, or against it: that comes first, in its own count, and then what it does to all places together. Where the two go different ways that is what it costs, and nobody calls it harm, or luck. */
function sayFactsForWish(game: Game, life: Life, x: Pick<Habit, 'when' | 'dos'>, v: Verdict & { wish: Wished }, most: number): string {
  const { wish, odds } = v;
  const [purpose, minded] = [v.purpose && !isSameAsWish(wish, countedBy(v.purpose)) ? v.purpose : undefined, v.minded.filter((y) => !y.of || !isSameAsWish(wish, [y.of]))];
  // What is wanted has been told with a number of its own.
  const what = sayFor(game, odds.changes.filter((c) => c.p !== wish.of.p || c.key !== wish.part), odds.better, placeOf(x)).join('');
  const all = odds.better === 0 ? '' : odds.better === wish.way ? allInAll(v)
    : `It ${odds.better > 0 ? 'does good' : 'costs something'} elsewhere: ${allInAll(v).replace(/^A/, 'a').replace(/\.$/, '')}${what && `: ${what}`}.`;
  const nights = { minded, odds: NOTHING, purpose };
  const helping = most > 0 && purpose ? helps(game, purpose) * wish.way : 0;
  const reason = [sayWished(game, life, wish), helping > 0 && sayFirst(game, life, purpose)].filter(Boolean).join(' ');
  return [helping < 0 ? sayAlthough(reason, sayFirst(game, life, purpose), wish.way) : reason, all, // What somebody minds more than any number is said wherever that is the price.
    ...(most > 0 ? [sayBeside(game, x, nights, 1, most), sayBeside(game, x, nights, -1, most)] : [sayBeside(game, x, nights, wish.way > 0 ? -1 : 1), wish.way < 0 && sayLoss(game, x, nights)])].filter(Boolean).join(' ');
}
/** What speaks for a piece of advice, and then what speaks against it. Where that is a figure it is said first that it does: whoever reads one beside a piece of advice takes it for the reason. */
const sayAlthough = (reason: string, against: string, way: number): string =>
  (/ with it, and /.test(against) ? `${reason.replace(/\.$/, '')}, although ${way > 0 ? 'something is worse for it' : 'it helps with something'}. ${against}` : sayBut(reason, against));
/**
 * What nights are with a habit and without it. What to do about it is said before all of it, and rests on what is said first here: what it was written for has the first word where that speaks for the advice, and is told as what speaks against it where it does. Of what only chance may have made
 * otherwise there is no figure. Of one that there is no advice about it is said whichever way it goes. `most` is how much else is told, and with 0 only what it takes.
 */
export function sayFacts(game: Game, life: Life, x: Pick<Habit, 'when' | 'dos'>, v: Verdict, most = 0): string {
  if (v.wish) return sayFactsForWish(game, life, x, { ...v, wish: v.wish }, most);
  const [way, helping] = [side(game, v), v.purpose ? helps(game, v.purpose) : 0];
  // How it is without it nobody knows of `half`, and what is known of it is told all the same.
  const mainly = !v.purpose ? '' : v.purpose.half ? sayPurpose(game, life, v.purpose) : sayFirst(game, life, v.purpose);
  if (way === 0) return [mainly, helping < 0 && (v.odds.torn ? EITHER : 'All in all most nights come to the same.')].filter(Boolean).join(' ');
  // Whoever has opened it is told what can be counted, and not only that there is more or less of something.
  // Where it is said whom it costs, nobody has to be told that there is something they have not seen yet.
  const lost = v.minded.some((y) => y.loss);
  const other = lost ? { ...v, unmet: undefined } : v;
  const [good, bad] = most > 0 ? [sayElse(game, life, other, way), sayElse(game, life, other, way > 0 ? -1 : 1)] : ['', ''];
  const beside = sayBeside(game, x, v, way, bad && (good || helping === way) ? 0 : good || bad ? 1 : Math.max(most, helping === way ? 0 : 1));
  const speaks = helping === way ? mainly : '';
  // Whoever is lost comes before any number.
  const reason = (lost && way < 0 ? [beside, speaks, good] : [speaks, good, beside]).filter(Boolean).join(' ') || allInAll(v);
  // Something that somebody minds can keep one that does harm all in all.
  const against = [helping === -way && mainly, bad, way > 0 && doesHarm(v) && allInAll(v)].filter(Boolean).join(' ');
  const price = way > 0 && lost ? ` It has its price. ${sayLoss(game, x, v)}`.trimEnd() : '';
  return `${against ? sayAlthough(reason, against, way) : reason}${price}`.trim();
}
/** Of another way that is the one somebody had until last evening: that both were so, each on its evening. */
export const sayTurnedBack = ({ then }: Turned): string => (then < 0 ? `You had it like that until last evening, and nights were worse for it then, by ${points(then)}. They are others now.` : 'You had it like that until last evening, and it was no worse then.');
/** Whether there is nothing to do about a habit, and nothing that it is for goes another way with it. */
const isPlain = (game: Game, v: Verdict): boolean => (v.word === undefined || v.word === 'leave') && side(game, v) === 0 && !v.undone && !v.soon && !v.turned && !v.purpose?.differs
  && (!v.idle || (!!v.asked && !!v.acts && !v.waits && !v.since));
/** How often one does something at night, and what keeps it from more, where that is so most of the times that it is called. */
export function sayHowOften(game: Game, life: Life, x: Pick<Habit, 'when' | 'ifs' | 'dos'>, v: Pick<Verdict, 'acts' | 'called'>): string {
  const [{ acts }, occasion] = [v, sayOccasion(game, life, x, v)];
  if (!acts || acts.asked === 0) return occasion;
  const [n, all] = [acts.did, acts.asked].map((y) => Math.max(1, Math.round(y / acts.nights))) as [number, number];
  const kept = /^: (“.+)$/s.exec(sayHinder(game, life, x, acts))?.[1];
  const does = acts.did === 0 ? `It is called ${times(all)} a night, and does nothing.` : `It does something ${acts.did < acts.nights ? 'less than once' : times(n)} a night${!kept && n * 2 < all ? `, of the ${all} times that it is called` : ''}.`;
  return [does, kept && `${kept.replace(/^“./, (y) => y.toUpperCase())}.`, occasion].filter(Boolean).join(' ');
}
/**
 * What is to be done about a habit, and why. `most` is how much of that is told beside what it takes: nothing in a list. `isQuoted` says that what its place has to say of several stands above them already.
 * Of one that there is nothing to do about it is only said what is plainly otherwise because of it, and how often it does something: whoever reads of ninety that nights come to the same finds none of those that are worth knowing about.
 */
export const sayVerdict = (...all: Parameters<typeof sayInFull>): string => {
  const [game, life, x, v, most = 0] = all;
  const said = isPlain(game, v) ? [v.purpose && isOfDays(life, v.purpose) && sayPurpose(game, life, v.purpose), sayBeside(game, x, { minded: v.minded, odds: NOTHING, purpose: v.purpose }, -1), sayElse(game, life, v), sayHowOften(game, life, x, v), most > 0 && sayUndoes(game, life, v)].map((y) => y && quoted(y)) : sayInFull(...all);
  return said.filter(Boolean).join(' ');
};
/** The same in two: what there is to know, in as few sentences as that takes, and what else there is to it, for whoever wants to read on. */
export function sayInFull(game: Game, life: Life, x: Habit, v: Verdict, most = 0, isQuoted = false): readonly [main: string, more: string] {
  const [way, facts, undone] = [side(game, v), sayFacts(game, life, x, v, most), sayUndone(game, life, x.id, v, most > 0)];
  // Whoever has opened it reads whose work it crosses, and who crosses its own.
  // That it does nothing clear for what is wanted is true of nearly all of them, and is there for whoever reads on.
  const noWish = most > 0 ? sayNoWish(game, v) : '';
  const [also, over] = [most > 0 ? `${undone} ${sayUndoes(game, life, v)} ${noWish}` : '', v.turnedOver ?? ''];
  const said = (): string => {
    // What is to be done about it is said once there is something: most times it ends in nothing.
    if (v.word === undefined) return doesHarm(v) ? sayHarm(game, life, x, v) : facts;
    if (v.word === 'rest') return `Let it rest${forWish(game, v)}. ${facts} ${over}\n${also}`;
    if (v.word === 'change') return `${sayWay(game, life, x, v.way!)}.${v.gains ? ` ${capital(sayMuch(game, v.gains))}, like that.` : v.by ? ` Most nights are better like that, by ${points(v.by)}.` : ''}${v.turned ? ` ${sayTurnedBack(v.turned)}` : ''} ${over} ${most > 0 ? '' : sayLoss(game, x, v)} ${most > 0 ? `${(way === 0 && !v.purpose?.differs) || (way > 0 && doesHarm(v)) ? '' : facts} ${also}` : ''}`;
    const brief = (text: string) => (isQuoted && (v.like ?? 0) > 1 ? text.replace(/: “.*$/s, '.') : text);
    if (v.word === 'redo') return `${v.stays ? STAYS : REDO} ${costsSome(v) ? `${facts} ${v.why ? '' : sayTired(game, v)}` : ''} ${brief(v.why ?? '')}`;
    if (v.blamed) return `Keep it${forWish(game, v)}. ${facts} ${over} ${brief(v.blamed)}\n${also}`;
    if (way > 0) return `Keep it${forWish(game, v)}${most > 0 && saySure(v) ? `: it helps${saySure(v)}` : ''}. ${facts} ${over}\n${also}`;
    // Of those that do harm only the worst are gone through at a time, and nobody can lay what they do not notice to rest.
    if (way < 0) return `${x.nature ? 'It had better be broken.' : 'It does harm. Others do more, so see to those first.'} ${facts}\n${also}`;
    // That nothing comes of it has a reason, and there is no need for another one.
    if (undone && !(most > 0 && sayElse(game, life, v))) return `It could rest: ${v.undone!.times === v.undone!.n ? 'nothing' : 'little'} comes of it. ${undone}\n${most > 0 ? `${sayUndoes(game, life, v)} ${noWish}` : ''}`;
    if (v.idle) return `${sayIdly(game, life, x, v)}\n${also}`;
    // What it is for goes worse with it, and nothing else speaks for it or against it.
    if (v.purpose?.differs) return `${helps(game, v.purpose) < 0 ? '' : 'It can stay. '}${facts}\n${also}`;
    return `${sayNeither(game, life, x, v)}\n${also}`;
  };
  const [main = '', more = ''] = said().split('\n').map((y) => y.replace(/ {2,}/g, ' ').trim());
  return [quoted(main), quoted(more)];
}

/** In what most nights are worse with one that does harm all in all: “less light”. */
export const harmIn = (game: Game, x: Pick<Habit, 'when' | 'dos'>, { odds }: Pick<Worth, 'odds'>): string => sayFor(game, odds.changes, -1, placeOf(x))[0] ?? '';
/** That it does harm, and what harm, for as long as nobody knows what is to be done about it. */
function sayHarm(game: Game, life: Life, x: Habit, v: Verdict): string {
  if (v.wish) return `It seems to do harm: ${sayMuch(game, v.wish)}.`;
  const what = harmIn(game, x, v);
  return `It seems to do harm: ${what || 'most nights are worse with it'}, by ${points(v.odds.by)}. ${sayLoss(game, x, v) || sayElse(game, life, v, -1)}`.trim();
}
/** What one costs that is to be kept all the same. It is the price of the good that has just been told, and no second piece of advice. Where somebody is lost for it that has been told as its price already. */
function sayPrice(game: Game, x: Habit, v: Verdict): string {
  const what = harmIn(game, x, v);
  return `${v.minded.some((y) => y.loss) ? 'All in all that is' : 'The price of that is'} ${points(v.odds.by)} on most nights${what && `: ${what}`}.`;
}
/**
 * What is said of a habit right after a night has been told as its doing, where that is not all there is to it: what it is worth goes by more than one thing, and whoever reads the list next is told nothing else there. `way` is whether it has just been praised (1) or blamed (-1).
 * It is one piece of advice, and what speaks against that is its price. Nothing where the list says the same.
 */
export function sayAlso(game: Game, life: Life, x: Habit, v: Verdict, way: 1 | -1): string {
  const goes = side(game, v);
  if (way < 0) {
    if (goes <= 0 || v.word !== 'leave') return '';
    const costs = !v.wish && doesHarm(v);
    return quoted([`Keep it all the same${forWish(game, v)}.`, sayFacts(game, life, x, costs ? { ...v, odds: NOTHING } : v), costs && sayPrice(game, x, v)].filter(Boolean).join(' '));
  }
  if (v.word === 'redo') return 'All the same it had better be rewritten, or rest.';
  if (v.word === undefined || goes >= 0) return '';
  const costs = v.wish ? '' : sayBeside(game, x, v, -1, 1, true) || (doesHarm(v) ? allInAll(v) : '');
  const why = costs && ` ${costs}`;
  return quoted(v.word === 'rest' ? `Let it rest all the same${forWish(game, v)}.${why}` : `All the same ${v.wish ? `it is in the way of ${sayWanted(game, v.wish)}` : 'it does harm'}.${why}`);
}

/** Who does most for what is wanted, and who is most in the way of it, whichever of them the page knows of. That is asked of each by itself, and of those that wait for the same together. */
export function sayForWish(game: Game, session: Session): string {
  if (!session.wish) return '';
  const { life } = session;
  const all = life.habits.flatMap((x) => { const v = verdictOf(game, session, x); return v?.wish ? [{ x, wish: v.wish }] : []; });
  const [helps, hinders] = [1, -1].map((way) => all.filter(({ wish }) => wish.way === way).sort((a, b) => b.wish.by - a.wish.by)) as [typeof all, typeof all];
  const it = sayWanted(game, subjectOf(session.wish));
  // Whoever has undone what the player's own hand had done this evening is not the one to be praised first.
  helps.sort((a, b) => Number(session.worked.against(life).has(a.x.id)) - Number(session.worked.against(life).has(b.x.id)));
  const more = (n: number, say: string) => (n > 1 ? `, and ${n - 1} more ${say}` : '');
  const said = [helps[0] && `“${nameIn(game, life, helps[0].x)}” does most for ${it}${more(helps.length, helps.length === 2 ? 'does something for it' : 'do something for it')}.`,
    hinders[0] && `“${nameIn(game, life, hinders[0].x)}” is most in the way of ${helps[0] ? 'that' : it}${more(hinders.length, hinders.length === 2 ? 'is as well' : 'are as well')}.`].filter(Boolean).join(' ');
  return said || (lotsInTheWay(game, session).length > 0 ? `For ${it} none of them makes a clear difference by itself. Together some do.` : `For ${it} none of them makes a clear difference.`);
}
/** What the page is still at once all numbers are known: on which of them it tries something else, and why on that one. Nothing where it tries nothing. */
export function sayTrying(game: Game, session: Session): string {
  const { trying, worth } = courtOf(game, session);
  const x = session.life.habits.find((y) => y.id === trying);
  const known = x && worth.get(keyOf(x));
  const harm = !known ? '' : known.wish ? sayMuch(game, known.wish) : harmIn(game, x, known);
  return known ? `The page tries what else to do with “${nameIn(game, session.life, x)}”${doesHarm(known) ? `, which seems to do harm${harm && `: ${harm}`}` : worn(x) > 0 ? ', which is worn' : ''}.` : '';
}
/** What a hand would find to do about all of them, in one line. */
export function sayAll(game: Game, session: Session): string {
  const all = session.life.habits.filter((x) => x.on);
  const known = judgedSoFar(game, session);
  if (known < all.length) return `The page goes through nights like this one, each time without one of them. ${known} of ${all.length}.`;
  if (!allJudged(game, session)) return sayTrying(game, session);
  const verdict = (x: Habit) => verdictOf(game, session, x);
  const count = (word: Word) => all.filter((x) => verdict(x)?.word === word).length;
  const [rest, change, redo] = [count('rest'), count('change'), count('redo')];
  const vain = sparedOnes(game, session, verdict).length;
  const them = (n: number) => (all.length === 1 ? 'it' : n === 1 ? 'one of them' : `${n} of them`);
  const what = [rest > 0 && `let ${them(rest)} rest`, change > 0 && `change ${them(change)}`, redo > 0 && `rewrite ${redo > 1 && rest + change > 0 ? redo : them(redo)}, or let ${redo === 1 ? 'it' : 'them'} rest`].filter(Boolean).join(', and ');
  const [n, others] = [rest + change + redo, all.length - rest - change - redo - vain];
  const waits = all.some((x) => { const v = verdict(x); return !x.nature && v?.word === 'leave' && side(game, v) < 0; });
  return [sayForWish(game, session), n > 0 && `${capital(what)}.`, vain > 0 && `${capital(them(vain))} could rest.`,
    others > 0 && (n + vain > 0 ? `The other${others === 1 ? '' : 's'} can ${waits ? 'wait' : `stay as ${others === 1 ? 'it is' : 'they are'}`}.` : all.length === 1 ? 'It can stay as it is.' : 'All of them can stay as they are.')].filter(Boolean).join(' ');
}

/** What a habit takes of ennui, for the list: what it took in the last night, where all of that is still remembered, or else what it takes. */
export function sayTakes(game: Game, life: Life, { id, dos }: Pick<Habit, 'id' | 'dos'>): string {
  const [night, { any, n, most }] = [lastNight(life), takes(game, life, dos)];
  const all = night && (life.spent.length < REMEMBERED || life.spent[0]!.at <= night.from) ? life.spent.filter((x) => x.by === id && x.at > night.from && x.at <= night.to).reduce((sum, x) => sum + x.n, 0) : 0;
  return all > 0 ? `Took ${all} ennui last night` : !any ? '' : n > 0 ? `Takes ${range(n, most)} ennui each time` : 'Takes ennui';
}
