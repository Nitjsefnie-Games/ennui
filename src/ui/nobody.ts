import { changes, gain, judge, MOVED, parting, withDraft, type Night } from '../core/again.ts';
import { quoted } from '../core/chronicle.ts';
import { BLANK_COST, NAGGING, type Game } from '../core/game.ts';
import { cardsHeld, livedWith, mind, nameOf, placeOf, roomFor } from '../core/habits.ts';
import { OTHERS, SURE, type Brief, type Odds } from '../core/odds.ts';
import type { Habit, HabitDraft, Life, WhenCard } from '../core/types.ts';
import { variants } from '../core/vary.ts';
import { nightsOf, points, sayChanges, sayDifference, strips } from './again.ts';
import { causeOf, closelyNow, liveClosely, movedAt, nightsNow, sayCause, sayMoved, sayShort, shortagesIn, type Cause } from './cause.ts';
import { mostTowards, type Doer } from './doer.ts';
import { h } from './dom.ts';
import { allFor, answerTo, beginning, blank } from './habits.ts';
import { asTold, eveOf, isMostlyIdle, knownOdds, liveOthers, liveWhile, mayBeBetter, mindedOf, nightAhead, nightsSoFar, oddsBetween, othersLike, purposeSoFar, takes, tonight, twinOf, type Cure, type Eve } from './odds.ts';
import { countedBy, helps, isCounted, isSameCount, nameSubject, sayPurposeOnce, subjectsOf, timesOf, wayOf, wentOnce, type Purpose, type Subject } from './purpose.ts';
import type { Session } from './session.ts';
import { sayHadIt } from './since.ts';
import { spoilt } from './spoilt.ts';
import { elsewhere, leastOf, sayCommon, triesAt, type Elsewhere } from './common.ts';
import { abreast, inFrames } from './frames.ts';
import { isAdvised, isDenied, lasts } from './verdict.ts';
import { keyOfWish, mayWish, sayMuch, subjectOf, weigh, wishBetween, type Wished } from './wish.ts';
import { nameIn, sayWhen } from './words.ts';

/** What comes up on nights like this one and is seen to by nobody: the evening says where they are weak, and not only the morning after. */

/** So many of them are named, and so many of those of which nobody counts how they went are tried at all. */
const FEW = 3;
/** A choice of no more than so many is gone through whole: where to put whoever it is about is what matters most, and of a few places taken at random the right one is mostly missing. */
const SMALL = 16;

/** Of several occasions for one thing so many are tried, those that come up most. */
const OCCASIONS = 2;

/** Something to write that has been tried, and what comes of it. */
export interface Helps {
  /** With an id it is one that is there already, word for word, and rests: nobody pays twice for the same. */
  draft: HabitDraft;
  odds: Odds;
  purpose?: Purpose | undefined;
  /** What it does for what is wanted most. */
  wish?: Wished | undefined;
  /** What helps is done in the place that it comes from. Nobody is told what that is, so `draft` is the plainest habit and this the one that was tried. */
  there?: HabitDraft;
  /** Where it is what somebody had until the evening before the last night: that it is, and what has changed since. */
  had?: string;
}
/** One thing that nobody sees to. */
export interface Weak {
  /** What a habit for it would wait for. */
  when: WhenCard;
  /** What goes wrong for it and how often in a night, where that is counted. */
  of?: Subject;
  n?: number;
  /** The plainest habit for it, and the best of what has been tried: `null` where nothing did any good, and nothing while that is not known. */
  plain: HabitDraft;
  helps?: Helps | null;
  /** Where nothing that waits for it did any good: what comes of the same on another occasion, or as another word on a habit that is there. */
  other?: Elsewhere | undefined;
  /** Where it comes from, where that is another place. */
  cause?: Cause | undefined;
  /** Whose doing most of it is, where that is one of the habits that there are. */
  whose?: Pick<Doer, 'h' | 'without'>;
}

const nameIt = ({ p, key }: WhenCard): string => `${p}.${key}`;
/** Those that are counted by the same are one thing. */
const lotOf = ({ when, of }: Pick<Weak, 'when' | 'of'>): string => (of ? countedBy(of).join() : nameIt(when));
const mean = (all: readonly number[]): number => all.reduce((sum, n) => sum + n, 0) / Math.max(1, all.length);

/** What has been found out in an evening, by the plainest habit for something, and with which habits that was. */
const known = new WeakMap<Life, Map<string, { with: string; helps: Helps | null; other?: Elsewhere | undefined }>>();
const knownOf = (eve: Life) => known.get(eve) ?? known.set(eve, new Map()).get(eve)!;
const keyOf = ({ when, ifs, dos }: HabitDraft): string => JSON.stringify([when, ifs, dos]);

/** What somebody has had a habit wait for until they had it wait for something else is theirs to leave as it is. */
function leftOnPurpose(session: Session): Set<string> {
  const [night, { habits }] = [session.night(), session.life];
  // An evening from before that was noted knows it only of those that there were before it.
  const waited = Object.entries(session.evening).flatMap(([id, { was, waited: all = was?.on ? [nameIt(was.when)] : [] }]) => { const x = habits.find((y) => y.on && y.id === Number(id)); return x ? all.filter((of) => of !== nameIt(x.when)) : []; });
  return new Set([...(night ? session.cured(night.to) : []), ...waited]);
}

/** All that comes up on every one of these nights and that no habit waits for, by what goes wrong for it: whatever goes wrong most stands first, and after that what nobody counts. */
function unseen(game: Game, session: Session, nights: readonly Brief[]): Weak[][] {
  const { life } = session;
  const [waits, left] = [new Set(life.habits.filter((x) => x.on).map((x) => nameIt(x.when))), leftOnPurpose(session)];
  const lots = new Map<string, Weak[]>();
  const leftOften = (name: string) => mean(nights.map((x) => x.unanswered[name] ?? 0));
  for (const name of new Set(nights.flatMap((x) => Object.keys(x.unanswered)))) {
    const when = { p: name.slice(0, name.indexOf('.')), key: name.slice(name.indexOf('.') + 1) };
    const spec = game.pastimes.get(when.p);
    const signal = spec?.signals[when.key];
    // Nobody is told of what they have still to meet.
    if (!signal || !(`signal:${name}` in life.firsts) || signal.quiet || spec!.no <= 0 || waits.has(name) || left.has(name) || nights.some((x) => (x.unanswered[name] ?? 0) < NAGGING)) continue;
    const plain = answerTo(game, life, when, true);
    if (!plain) continue;
    const [of] = subjectsOf(game, { when, dos: [] }) as [Subject];
    const isWrong = of.shows?.every((key) => wayOf(game, when.p, key) < 0) ?? false;
    // Of what hardly ever goes wrong there is nothing to see to, however often it comes up.
    if (isCounted(of) && isWrong && nights.some((x) => timesOf(game, of, x) < NAGGING)) continue;
    const lot = lotOf({ when, ...(isWrong && { of }) });
    lots.set(lot, [...(lots.get(lot) ?? []), { when, plain, ...(isWrong && { of, n: Math.round(mean(nights.map((x) => timesOf(game, of, x)))) }) }]);
  }
  const all = [...lots.values()].map((lot) => lot.sort((a, b) => leftOften(nameIt(b.when)) - leftOften(nameIt(a.when))));
  return all.sort((a, b) => (b[0]!.n ?? 0) - (a[0]!.n ?? 0) || leftOften(nameIt(b[0]!.when)) - leftOften(nameIt(a[0]!.when)));
}

/** What else comes to mind of a habit that is a matter of a small choice: that one and every other choice, or nothing where it is none. */
function choicesOf(game: Game, life: Life, from: HabitDraft): HabitDraft[] {
  const small = ([deed]: HabitDraft['dos']) => (deed ? game.pastimes.get(deed.p)!.deeds[deed.key]!.slots ?? [] : []).filter((x) => x.options(life.pastimes[deed!.p]?.s, true).length <= SMALL).map((x) => x.name);
  const names = small(from.dos);
  return names.length === 0 ? [] : [from, ...variants(game.pastimes, life, from).filter(({ card, draft }) => card > draft.ifs.length && names.some((x) => draft.dos[0]!.args[x] !== from.dos[0]!.args[x])).map((x) => x.draft)];
}
/** The plainest habit for something, and what else comes to mind: also whatever else can be done there that is a matter of a small choice. Nobody is told to pay for it with ennui each time. */
function waysOf(game: Game, life: Life, plain: HabitDraft): HabitDraft[] {
  const whole = [plain, ...allFor(game, life, plain.when).filter((x) => x.dos[0]!.key !== plain.dos[0]?.key)].flatMap((from) => choicesOf(game, life, from));
  const all = [plain, ...whole, ...othersLike(game, life, plain).map((x) => x.draft)].map(({ when, ifs, dos }) => ({ name: nameOf(game.pastimes, { when, dos }), when, ifs, dos }));
  return all.filter((x, i) => all.findIndex((y) => keyOf(y) === keyOf(x)) === i && !twinOf(life, x)?.on && !takes(game, life, x.dos).any);
}

/** What leaves less of it to be sent from the place that it comes from. */
const waysThere = (game: Game, life: Life, { when }: HabitDraft, { p, source }: Cause): HabitDraft[] => source.less.flatMap(({ key, args }): HabitDraft[] => {
  const dos = [{ p, key, args }];
  const from = { name: nameOf(game.pastimes, { when, dos }), when, ifs: [], dos };
  const all = choicesOf(game, life, from);
  return all.length > 0 ? all : [from];
}).filter((x) => !takes(game, life, x.dos).any);

/**
 * The best of what comes to mind about something: what goes wrong for it does so clearly less often, or most nights are better, and nights are neither worse for it nor is anything lost that somebody minds.
 * Where it comes from another place, what can be done there is tried first, and the first that helps will do: nobody is told which it was.
 * Whatever has done nothing for it on the first night is not asked further, and the best is asked of as many nights again, since the best of many is the luckiest as well.
 */
export function* findHelp(game: Game, session: Session, plain: HabitDraft, isRead = true): Generator<void, Helps | null> {
  const [found, all] = [knownOf(tonight(game, session)), `${livedWith(session.life.habits)} ${keyOfWish(session.wish)}`];
  const old = found.get(keyOf(plain));
  if (old?.with === all) return old.helps;
  const one = yield* search(game, session, plain, old?.helps?.there ?? old?.helps?.draft);
  const had = one && !one.there && (yield* sayHadIt(game, session, one.draft));
  const helps = had ? { ...one, had } : one;
  if (isRead) found.set(keyOf(plain), { with: all, helps });
  return helps;
}
/** With `most` it tries no more ways to write it than that, those first that do most about it on the first night, and the first that is good enough will do. */
function* search(game: Game, session: Session, plain: HabitDraft, old?: HabitDraft, most?: number): Generator<void, Helps | null> {
  const first = old && { name: old.name, when: old.when, ifs: old.ifs, dos: old.dos };
  const { life } = session;
  const [seconds, was]: [number, Eve] = [nightAhead(session), { life: tonight(game, session), habits: life.habits }];
  /** Whatever is done about it, it goes by what the thing itself is counted by. */
  const it = { when: plain.when, dos: [] };
  const [of] = subjectsOf(game, it) as [Subject];
  /** With `aimed` it has to do something about the thing itself: whatever else may be better for something done elsewhere has nothing to do with it. */
  const isGood = function* (draft: HabitDraft, aimed = false): Generator<void, (Helps & { now: Eve; much: number }) | undefined> {
    const now: Eve = { life: was.life, habits: withDraft(life, draft) };
    const at = (n: number) => { const all = nightsSoFar(seconds, was, now, n); return { by: mean(all.map(([a, b]) => gain(a, b))), aim: purposeSoFar(game, seconds, was, now, it, n) }; };
    yield* liveOthers(game, seconds, [was, now], 1);
    const { by, aim } = at(1);
    const [wanted, first] = [session.wish && subjectOf(session.wish), nightsSoFar(seconds, was, now, 1)];
    const isLess = !!aim && helps(game, { ...aim, differs: aim.now !== aim.was }) > 0;
    if (aimed ? !isLess : by < MOVED && !(wanted && (weigh(game, wanted, first)?.way ?? 0) > 0) && !isLess) return undefined;
    // For as long as anything good may still come of it: less of the thing itself on each of the first nights, more of what is wanted, or most nights that are better.
    const may = (n: number): boolean => nightsSoFar(seconds, was, now, Math.min(n, OTHERS)).every(([a, b]) => wentOnce(game, of, a, b) > 0) || (!aimed && (mayWish(game, session, was, now, n) || mayBeBetter(seconds, was, now, n)));
    if (!(yield* liveWhile(game, seconds, [was, now], OTHERS, may)) || (!knownOdds(seconds, was, now) && !(yield* liveWhile(game, seconds, [was, now], SURE, may)))) return undefined;
    const odds = asTold(life, yield* oddsBetween(game, seconds, was, now));
    const purpose = purposeSoFar(game, seconds, was, now, it);
    const wish = yield* wishBetween(game, session, was, now);
    const way = purpose ? helps(game, purpose) : 0;
    const isWorse = odds.better < 0 || (!!odds.split && odds.split.worse.n > odds.split.better.n);
    if (wish && wish.way < 0) return undefined;
    // What helps with what is wanted may cost something elsewhere, and says so.
    if (!wish && (isWorse || way < 0 || (odds.better === 0 && way === 0) || mindedOf(game, life, seconds, was, now).some((x) => !x.good))) return undefined;
    if ((aimed && way <= 0) || isMostlyIdle(seconds, now, life.nextHabit)) return undefined;
    return { draft, odds, purpose, wish, now, much: way > 0 ? Math.abs(purpose!.was - purpose!.now) / Math.max(purpose!.was, purpose!.now) : 0 };
  };
  const goesOn = function* ({ now, purpose, odds, wish }: Helps & { now: Eve }): Generator<void, boolean> {
    // For that as many nights have been asked already, but none of the evening before.
    if (wish) return !(yield* isDenied(game, session, was.habits, now.habits, wish));
    const goes = ([a, b]: ReturnType<typeof nightsSoFar>[number]) => (odds.better > 0 ? gain(a, b) >= MOVED : (timesOf(game, of, b) - timesOf(game, of, a)) * (purpose!.now - purpose!.was) > 0);
    if (!(yield* liveWhile(game, seconds, [was, now], SURE, (n) => nightsSoFar(seconds, was, now, n).slice(OTHERS).filter((x) => !goes(x)).length <= 1))) return false;
    // What does nothing for the thing itself is there for the nights alone, and then it has to be so on the evening before as well.
    return purpose && helps(game, purpose) > 0 ? yield* lasts(game, session, was.habits, now.habits) : yield* isAdvised(game, session, was.habits, now.habits, odds.by);
  };
  const found = ({ draft, odds, purpose, wish }: Helps): Helps => {
    const twin = twinOf(life, draft);
    return { ...(draft.dos[0]!.p === cause?.p ? { draft: plain, there: draft } : { draft: twin ? { id: twin.id, name: twin.name, when: twin.when, ifs: twin.ifs, dos: twin.dos } : draft }), odds, purpose, wish };
  };
  yield* liveOthers(game, seconds, [was]);
  const cause = causeOf(game, nightsNow(game, session), plain.when);
  // What helped with other habits beside it most likely still does.
  const still = first && (yield* isGood(first, first.dos[0]!.p === cause?.p));
  if (still) return found(still);
  const glance = (all: readonly HabitDraft[]) => liveOthers(game, seconds, [was, ...all.map((draft): Eve => ({ life: was.life, habits: withDraft(life, draft) }))], 1);
  const there = cause ? waysThere(game, life, plain, cause).slice(0, most) : [];
  // Whoever tries few of them asks all at once, and else the first that helps saves the others.
  if (most !== undefined) yield* glance(there);
  for (const draft of there) {
    const one = yield* isGood(draft, true);
    if (one && (yield* goesOn(one))) return found(one);
  }
  const good: ((Helps & { now: Eve; much: number }) | undefined)[] = [];
  const ways = waysOf(game, life, plain).slice(0, most);
  // The first night of each says whether it is asked further, and all of those can be lived side by side.
  yield* glance(ways);
  if (most !== undefined) {
    const left = new Map(ways.map((draft) => { const [[, night] = []] = nightsSoFar(seconds, was, { life: was.life, habits: withDraft(life, draft) }, 1); return [draft, night ? timesOf(game, of, night) : 0]; }));
    // What goes wrong is there to be less of.
    ways.sort((a, b) => left.get(a)! - left.get(b)!);
  }
  if (most === undefined) yield* abreast(ways.map(function* (draft, i): Generator<void, void> { good[i] = yield* isGood(draft); }));
  else for (const draft of ways) {
    const one = yield* isGood(draft);
    if (one && (yield* goesOn(one))) return found(one);
  }
  for (const x of good.filter((x) => x !== undefined).sort((a, b) => (b.wish?.by ?? 0) - (a.wish?.by ?? 0) || b.much - a.much || b.odds.by - a.odds.by).slice(0, 2)) if (yield* goesOn(x)) return found(x);
  return null;
}

/** What the best of the ways that were tried for something would do about it elsewhere, by their first night. It is asked once in an evening. */
function* findElsewhere(game: Game, session: Session, of: Subject, plain: HabitDraft, n: number, isRead: boolean): Generator<void, Elsewhere | undefined> {
  const [{ life }, eve, seconds] = [session, tonight(game, session), nightAhead(session)];
  const [found, all] = [knownOf(eve), `${livedWith(life.habits)} ${keyOfWish(session.wish)}`];
  const old = found.get(keyOf(plain));
  if (old?.with === all && 'other' in old) return old.other;
  const was: Eve = { life: eve, habits: life.habits };
  const left = (x: HabitDraft) => { const [[, night] = []] = nightsSoFar(seconds, was, { life: eve, habits: withDraft(life, x) }, 1); return night ? timesOf(game, of, night) : Infinity; };
  const ways = waysOf(game, life, plain).map((x) => ({ x, n: left(x) })).sort((a, b) => a.n - b.n).map(({ x }) => x.dos);
  const other = yield* elsewhere(game, session, of, ways, n);
  if (isRead && old?.with === all) found.set(keyOf(plain), { ...old, other });
  return other;
}

/** So many things that go wrong are asked about for whoever has just come back, in so many ways each. */
const [SOON, PLAINEST] = [3, 8];
/** The first of the things that nobody sees to, those that go wrong most first, that something can be done about. What that is, and how far one gets with it, is for the page of habits to find: it tries many more ways, and says the better number. */
export function* firstIdea(game: Game, session: Session): Generator<void, Weak | undefined> {
  const { life } = session;
  const base: Eve = { life: tonight(game, session), habits: life.habits };
  yield* liveOthers(game, nightAhead(session), [base]);
  const lots = unseen(game, session, nightsSoFar(nightAhead(session), base, base).map(([x]) => x)).filter(([x]) => x!.of).slice(0, SOON);
  for (const [x] of lots) if (yield* search(game, session, x!.plain, undefined, PLAINEST)) return x;
  return undefined;
}

/** By what it is remembered that somebody has asked what the page would do about something, or has tried something themselves that did no good. Another life has other answers. */
const askedOf = (game: Game, { no }: Pick<Life, 'no'>, when: WhenCard): string => `how ${no} ${subjectsOf(game, { when, dos: [] }).flatMap(countedBy).join() || nameIt(when)}`;
/** Whether they get to read what the page has found, and not only that it has found something. */
export const isAsked = (game: Game, { life, said }: Pick<Session, 'life' | 'said'>, when: WhenCard): boolean => (said[askedOf(game, life, when)] ?? 0) > 0;
export const asks = (game: Game, session: Session, when: WhenCard): void => session.saying(askedOf(game, session.life, when));

/** So many habits are asked whether something is their doing, those that have done the most first. */
const DOERS = 12;
/** Whose doing it is, of those that do something where it goes wrong or where it comes from. */
function* whoseDoing(game: Game, session: Session, { of, cause }: Weak): Generator<void, Weak['whose']> {
  if (!of) return undefined;
  const those = session.life.habits.filter((x) => x.on && [of.of.p, cause?.p].includes(placeOf(x))).sort((a, b) => b.done - a.done).slice(0, DOERS);
  const { h: x, without } = yield* mostTowards(game, session, those, (night) => timesOf(game, of, night),
    // A candle that nobody lights is not blown out. That is no fault of whoever lights it.
    (nights) => nights.filter(([a, b]) => gain(a, b) <= -MOVED).length * 2 <= nights.length);
  return x && { h: x, without };
}

/** Those that are named: what something can be done about for what is wanted, whatever else something can be done about before the others, and in the order of how much goes wrong. */
export function chosen(lots: readonly Weak[]): Weak[] {
  const those = [...lots.filter((x) => x.helps?.wish), ...lots.filter((x) => x.helps && !x.helps.wish), ...lots.filter((x) => !x.helps)].slice(0, FEW);
  return lots.filter((x) => those.includes(x)).sort((a, b) => (b.helps?.wish?.by ?? 0) - (a.helps?.wish?.by ?? 0));
}

/** Finds out what nobody sees to and what there is to do about it. `tell` hears of it each time that more is known. Where nobody reads that yet (`isRead`) nothing counts as said, or as found. */
export function* weakSpots(game: Game, session: Session, tell: (all: readonly Weak[], over: boolean) => void, isRead = true): Generator<void, void> {
  const { life } = session;
  const [eve, seconds] = [tonight(game, session), nightAhead(session)];
  const base: Eve = { life: eve, habits: life.habits };
  yield* liveOthers(game, seconds, [base]);
  /** What has to do with what is wanted is tried before anything else. */
  const near = ([x]: Weak[]) => (!session.wish ? 0 : x!.of && isSameCount(x!.of, subjectOf(session.wish)) ? 2 : x!.when.p === session.wish.p ? 1 : 0);
  const nights = nightsSoFar(seconds, base, base).map(([x]) => x);
  const lots = unseen(game, session, nights).map((lot) => lot.map((x): Weak => ({ ...x, cause: causeOf(game, nights, x.when) }))).sort((a, b) => near(b) - near(a));
  const found = knownOf(eve);
  /** A habit has been written about the same thing already, only for another occasion: it is brought up only where that leaves something to do. */
  const isMinded = ({ of }: Weak) => !!of && life.habits.some((x) => x.on && subjectsOf(game, x).some((y) => isSameCount(y, of)));
  const isHeard = ({ when, plain }: Weak) => (session.said[`nobody ${nameIt(when)}`] ?? 0) > 0 && !found.has(keyOf(plain));
  const shown = new Map<Weak[], Weak>();
  const say = (over: boolean) => tell(chosen(lots.flatMap((lot) => shown.get(lot) ?? [])), over);
  for (const lot of lots) if (lot[0]!.of && !isMinded(lot[0]!) && !isHeard(lot[0]!)) shown.set(lot, lot[0]!);
  say(false);
  let uncounted = 0;
  for (const lot of lots) {
    // Whatever comes after these goes wrong less often, and would not be named.
    if ([...shown.values()].filter((x) => x.helps).length >= FEW || (!lot[0]!.of && uncounted++ >= FEW)) break;
    let [best, last]: [Weak | undefined, Weak | undefined] = [undefined, undefined];
    for (const it of lot.slice(0, OCCASIONS)) {
      const help = yield* findHelp(game, session, it.plain, isRead);
      last ??= { ...it, helps: help };
      if (help) { best = { ...it, helps: help }; break; }
    }
    if (best) shown.set(lot, best);
    else if (shown.has(lot)) shown.set(lot, last!);
    say(false);
  }
  for (const x of chosen([...shown.values()])) {
    const whose = yield* whoseDoing(game, session, x);
    if (!whose) continue;
    for (const [lot, y] of shown) if (y === x) shown.set(lot, { ...x, whose });
    say(false);
  }
  // The occasions for something else come last: they are many, and whatever is told before does not wait for them.
  for (const x of chosen([...shown.values()])) {
    if (x.helps !== null || !x.of || x.cause) continue;
    const other = yield* findElsewhere(game, session, x.of, x.plain, x.n!, isRead);
    if (!other) continue;
    for (const [lot, y] of shown) if (y === x) shown.set(lot, { ...x, other });
    say(false);
  }
  // That nothing helps is said once, and nobody is told of it again.
  if (isRead) for (const x of chosen([...shown.values()])) if (!x.helps && !x.other && !session.said[`nobody ${nameIt(x.when)}`]) session.saying(`nobody ${nameIt(x.when)}`);
  say(true);
}

const times = (n: number): string => (n === 0 ? 'none' : String(n));
/** What it is, and how often something goes wrong for it. */
export function sayWeak(game: Game, life: Life, { when, of, n }: Weak): string {
  const what = sayWhen(game, when, life).replace(/^When (.)/, (_, x: string) => x.toUpperCase());
  return `“${what}.”${of ? ` ${nameSubject(game, life, of)}: ${n} a night.` : ''}`;
}
/** What is said of it unasked: where it comes from, whose doing it is, and how far the page has got with it. How is for whoever asks, and the number is one to beat: once they have `asked` it stands there with that. */
export function sayHelp(game: Game, life: Life, { helps: it, other, cause, whose }: Weak, asked = false): string {
  return [cause && sayCause(game, cause), whose?.h && `“${nameIn(game, life, whose.h)}” does most towards it: ${times(whose.without)} a night without that.`,
    it === undefined ? '' : it === null && other ? `${asked ? `Nothing that waits for this did any good, but something does ${leastOf(other) === other.own ? 'as another word on a habit that you have' : 'on another occasion'}` : 'Something can be done about it'}: ${times(leastOf(other))}, and not ${times(other.was)}.`
      : it === null ? `Nothing that the page tried did any good${cause ? ', neither here nor there' : ''}. Write one yourself.` : !asked && `Something can be done about it: ${sayPar(game, it)}.`].filter(Boolean).join(' ');
}
function sayPar(game: Game, { odds, purpose, wish }: Helps): string {
  if (wish) return sayMuch(game, wish);
  return purpose && helps(game, purpose) > 0 ? `${times(purpose.now)}, and not ${times(purpose.was)}` : `most nights better by about ${points(odds.by)}`;
}
/** What the page would do about it, for whoever has asked. Where it would do something in another place it says no more than how it is made there. */
export const sayAsked = (game: Game, life: Life, { of, cause }: Weak, it: Helps): string => `${it.there && cause ? `${cause.source.say} ` : ''}${sayFound(game, life, it, of)}`;
/** The habit that rests and is what has been found: see `Helps.draft`. */
const restingIn = ({ habits }: Pick<Life, 'habits'>, { id }: Pick<HabitDraft, 'id'>): Habit | undefined => habits.find((x) => x.id === id && !x.on);
/** The same of something that has been found: with `of` it has been said already what is counted. Nobody has it yet, and so it is called a suggestion. */
export function sayFound(game: Game, life: Life, { draft, odds, purpose, wish, there, had = '' }: Helps, of?: Subject): string {
  // What there is to find out is not given away.
  const twin = restingIn(life, draft);
  const name = twin ? `“${nameIn(game, life, twin)}” awake, which rests now` : there ? `something that can be done ${of ? 'there' : `in the ${game.pastimes.get(placeOf(there))!.name}`}` : `a suggestion, “${nameOf(game.pastimes, draft, life)}”`;
  if (wish) return `${sayMuch(game, wish).replace(/^./, (x) => x.toUpperCase())}, with ${name}.${odds.better === 0 ? '' : ` All in all most nights go ${odds.better > 0 ? 'better' : 'worse'} for it, by about ${points(odds.by)}.`} ${had}`.trim();
  const less = purpose && helps(game, purpose) > 0 ? `${of ? '' : `${nameSubject(game, life, purpose)}: `}${times(purpose.now)}, and not ${times(purpose.was)}, with ${name}.` : '';
  const more = `ost nights go better by about ${points(odds.by)}${less ? ' for it' : ` with ${name}`}.`;
  const better = odds.better <= 0 ? '' : of && !less ? `That stays much as it is, but m${more}` : `M${more}`;
  return `${less.replace(/^./, (x) => x.toUpperCase())} ${better} ${had}`.replace(/ {2,}/g, ' ').trim();
}

/** What several habits have in common that were tried against one thing, once it is known whether the same does more elsewhere. That takes dozens of nights, and so it is found out for whoever asks. */
export function* commonTo(game: Game, session: Session, common: NonNullable<ReturnType<typeof triesAt>>): Generator<void, Lead> {
  const [{ life }, { of, tries }] = [session, common];
  const found = yield* elsewhere(game, session, of, tries.map((x) => x.draft.dos), tries[0]!.now);
  if (found) return { say: sayCommon(game, life, common, found) };
  const plain = answerTo(game, life, of.of, true);
  const help = plain && (yield* findHelp(game, session, plain));
  const instead = help?.purpose && isSameCount(help.purpose, of) && helps(game, help.purpose) > 0 && help.purpose.now < tries[0]!.now / 2 ? help.purpose.now : undefined;
  if (instead !== undefined) return { say: sayCommon(game, life, common, undefined, instead) };
  yield* liveClosely(game, session);
  const [lack] = closelyNow(game, session).flatMap(({ lacked }) => Object.entries(lacked)).filter(([key, x]) => key.startsWith(`${of.of.p}.`) && x.when !== undefined && isSameCount(subjectsOf(game, { when: { p: of.of.p, key: x.when }, dos: [] })[0]!, of));
  return { say: `${sayCommon(game, life, common, undefined)}${lack ? ' It may be something for a hand.' : ''}`, ...(lack && { at: { p: of.of.p, what: lack[1].what } }) };
}

/** So many wordings have to come to nothing in an evening before somebody is led to what is the matter. */
const VAIN = 3;
const vain = new WeakMap<Life, Set<string>>();
/** Something for whoever has had a few drafts turned down, and what a habit for it begins with where it is not what they are writing about already. */
export interface Lead {
  say: string;
  write?: HabitDraft;
  /** Where to look, where no habit does it. */
  at?: { p: string; what: string };
}
/**
 * Hears of a wording that did no good. Once there have been a few, and there is ennui for one that does, it says what is the matter: where that comes from which they are writing about, or what is lacking for the longest and what all habits do about it
 * together, or else what goes wrong most.
 */
export function* leadFrom(game: Game, session: Session, draft: HabitDraft): Generator<void, Lead | undefined> {
  const { life } = session;
  const eve = tonight(game, session);
  const those = vain.get(eve) ?? vain.set(eve, new Set()).get(eve)!;
  those.add(keyOf(draft));
  if (those.size < VAIN || life.ennui < BLANK_COST) return undefined;
  yield* liveOthers(game, nightAhead(session), [{ life: eve, habits: life.habits }]);
  yield* liveClosely(game, session);
  const [nights, closely] = [nightsNow(game, session), closelyNow(game, session)];
  const from = (when: WhenCard): string => {
    const cause = causeOf(game, nights, when);
    return cause ? `${sayCause(game, cause)} ${cause.source.say} ${sayMoved(game, cause.p, cause.source.what, movedAt(life, closely, cause.p, cause.source.what), 'put')}`.trim() : '';
  };
  const mine = from(draft.when);
  if (mine) return { say: `${sayWhen(game, draft.when, life).replace(/^When (.)/, (_, x: string) => `“${x.toUpperCase()}`)}.” ${mine}` };
  const isMine = (when?: WhenCard) => !!when && nameIt(when) === nameIt(draft.when);
  const [short] = shortagesIn(game, life, closely);
  if (short) return { say: sayShort(game, short), ...(!isMine(short.when) && beginning(life, short.when)) };
  const worst = unseen(game, session, nights).find(([x]) => x!.of && !isMine(x!.when))?.[0];
  return worst && { say: `${sayWeak(game, life, worst)} ${from(worst.when)}`.trim(), write: blank(worst.when.p, worst.when) };
}

/** One thing that nobody sees to, as it stands on the page. */
interface Row {
  el: HTMLElement;
  say: HTMLElement;
  does: HTMLElement;
  /** The press that asks what the page would do, and what it says to that. */
  ask: HTMLElement;
  how: HTMLElement;
  found: HTMLElement;
  key: HTMLButtonElement;
  warns: ReturnType<typeof spoilt>;
  tried: string;
  of: Weak;
}
/** The place on the page of habits where that is said, with one press from each to a habit that waits for it and has nothing else on it yet, and another one for what the page would do. It has its room from the beginning. The first that something helps with goes to `top` as soon as that is known, if there is room for it, and stays there. One that rests and would help is woken by a button that says so, and all else opens. Where it is `folded` it is a line that opens and says the first of them, and is there once there is anything behind it. */
export function nobodySees(game: Game, session: Session, edit: (draft: HabitDraft) => void, wake: (x: Habit) => void, top: (el: HTMLElement) => boolean = () => false, folded = false): { el: HTMLElement; work: Generator<void, void> } {
  const { life } = session;
  const [list, line] = [h('div', { class: 'on-offer' }), h('p', { class: 'note', role: 'status' }, 'The page goes through nights like this one, for what nobody sees to.')];
  const rows = new Map<string, Row>();
  const hint = h('span', { class: 'first-of-them' });
  let risen: HTMLElement | undefined;
  /** What the page would do about it waits until somebody asks, or has tried something themselves. */
  const draw = (row: Row) => {
    const { of: x } = row;
    row.say.textContent = quoted(sayWeak(game, life, x));
    const known = isAsked(game, session, x.when);
    row.does.textContent = quoted(sayHelp(game, life, x, known));
    row.ask.hidden = !x.helps || known;
    row.how.hidden = !x.helps || !known;
    if (!x.helps || !known) return;
    row.found.textContent = quoted(sayAsked(game, life, x, x.helps));
    const twin = restingIn(life, x.helps.draft);
    row.key.textContent = twin ? 'Wake it' : 'Try it like that';
    row.key.hidden = twin ? cardsHeld(life) + roomFor(life, twin) > mind(life) : !!x.helps.there;
    // What is suggested may spoil the night that somebody works at. Each suggestion is asked about once.
    const tried = keyOf(x.helps.draft);
    if (row.tried !== tried) row.warns.ask(twin ? life.habits.map((y) => (y === twin ? { ...y, on: true } : y)) : withDraft(life, x.helps.draft));
    row.tried = tried;
  };
  const tell = (all: readonly Weak[], over: boolean) => {
    for (const x of all) {
      const of = lotOf(x);
      const row = rows.get(of) ?? ((): Row => {
        const [say, does, found, warns] = [h('span', {}), h('small', {}), h('p', { role: 'status' }), spoilt(session)];
        const twin = () => restingIn(life, mine.of.helps!.draft);
        const key = h('button', { onclick: () => { const x = twin(); if (x) wake(x); else edit(mine.of.helps!.draft); } });
        const how = h('div', { class: 'how' }, found, warns.el, key);
        const ask = h('button', { class: 'ask-how', onclick: () => { asks(game, session, mine.of.when); draw(mine); } }, 'What would the page do?');
        const mine: Row = { say, does, ask, how, found, key, warns, tried: '', of: x, el: h('div', { class: 'weak' }, h('button', { class: 'wide', onclick: () => edit(blank(mine.of.when.p, mine.of.when)) }, say, does), ask, how) };
        rows.set(of, mine);
        return mine;
      })();
      row.of = x;
      draw(row);
    }
    // What the page would do about it has been read by whoever has asked, and is no news in front of many habits.
    const best = all.find((x) => x.helps && !(folded && isAsked(game, session, x.when)));
    const first = best && rows.get(lotOf(best))!.el;
    if (!risen && first && top(first)) risen = first;
    const below = all.filter((x) => rows.get(lotOf(x))!.el !== risen);
    const now = below.map((x) => rows.get(lotOf(x))!.el);
    const next = below.find((x) => x.helps) ?? below[0];
    hint.textContent = next ? quoted(sayWeak(game, life, next)) : '';
    // Under a finger nothing is put anew that has not changed.
    if (now.length !== list.childElementCount || now.some((x, i) => x !== list.children[i])) list.replaceChildren(...now);
    line.hidden = all.length > 0;
    // Where there is nothing to suggest nobody need read that.
    if (over || folded) el.hidden = now.length === 0;
  };
  const name = 'What nobody sees to';
  const el = folded ? h('details', { class: 'nobody-sees by-place', hidden: true }, h('summary', {}, h('span', {}, name, ' ', hint)), list) : h('section', { class: 'nobody-sees', 'aria-label': name }, h('h3', {}, name), line, list);
  return { el, work: weakSpots(game, session, tell) };
}


/** For each cure that did no good, something better, if there is anything: the morning finds what the evening does. */
export function* findBetter(game: Game, session: Session, cures: readonly Cure[]): Generator<void, void> {
  // One that rests has been offered by nobody but the player.
  for (const cure of cures) if (cure.harms && !cure.wakes) cure.other((yield* findHelp(game, session, cure.draft)) ?? undefined);
}

/** What there is to say of one such night without a habit and with it: whether it goes better for it and in what, what becomes of what the habit is for, and where the two part. */
export function sayOneNight(game: Game, life: Life, without: Night, has: Night, it: Habit, habits: readonly Habit[]): string {
  const { better, p } = judge(without, has);
  const parted = sayDifference(game, life, without, has, new Map(habits.map((x) => [x.id, nameIn(game, life, x)])), ['Without it', 'With it'], 'Both go the same way');
  if (!parting(without, has)) return `Both go the same way, to the second. ${has.calls.some((c) => c.h === it.id) ? 'It is called, and nothing comes of it.' : 'Nothing calls it.'}`;
  const [aim] = subjectsOf(game, it);
  return [`This one ${better === 0 ? 'comes to the same with it' : `goes ${better > 0 ? 'better' : 'worse'} with it`}.`, p && sayChanges(game, changes(without, has).map((x) => ({ ...x, gone: false })), better, placeOf(it)),
    aim && sayPurposeOnce(game, life, aim, without, has, ['with it', 'without it']), parted].filter(Boolean).join(' ');
}
/** For whoever has had no night yet that could be gone through again: one like the night to come, without a habit and with it, behind a press. */
export function oneNight(game: Game, session: Session): { el: HTMLDetailsElement; live(it: Habit, habits: readonly Habit[]): void } {
  const [two, said] = [strips(), h('p', { role: 'status' })];
  two.name('without it', 'with it');
  let turn = 0;
  let latest: [Habit, readonly Habit[]] | undefined;
  const el: HTMLDetailsElement = h('details', { class: 'once-more', ontoggle: () => {
    if (!el.open) return;
    show();
    el.scrollIntoView({ block: 'center' });
  } }, h('summary', {}, 'A night like this one, without it and with it'), two.el, said, h('p', { class: 'note' }, 'It is one of many. What most of them are like stands over the cards.'));
  function show() {
    const mine = ++turn;
    if (!el.open || !latest) return;
    const [it, habits] = latest;
    said.textContent = 'You lie down for a moment, with your eyes open.';
    inFrames((function* (): Generator<void, void> {
      const [left, { life }] = [yield* eveOf(game, tonight(game, session), 1), session];
      const [without, has] = (yield* nightsOf(game, left, left.now + nightAhead(session), [habits.filter((x) => x.id !== it.id), habits])) as [Night, Night];
      if (mine !== turn) return;
      two.show(without, has, placeOf(it));
      // There is one number, and that is of most nights.
      two.weigh({ better: 0, by: 0 });
      two.sweep();
      said.textContent = quoted(sayOneNight(game, life, without, has, it, habits));
    })(), () => mine === turn && el.isConnected);
  }
  return { el, live(it, habits) {
    latest = [it, habits];
    show();
  } };
}
