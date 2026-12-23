import { MOVED, withDraft } from '../core/again.ts';
import { quoted } from '../core/chronicle.ts';
import { lastNight } from '../core/evening.ts';
import { fray, SPENT as REMEMBERED, type Game } from '../core/game.ts';
import { placeOf, waitsLike } from '../core/habits.ts';
import { OTHERS, type Odds } from '../core/odds.ts';
import type { Judged } from '../core/save.ts';
import type { Habit, Life, Tick } from '../core/types.ts';
import { BUDGET, points, sayFor } from './again.ts';
import { sayCard } from './habits.ts';
import { inVain, sayInVain } from './invain.ts';
import { askedOn, asTold, countOf, gainsOf, isEvening, isMostlyIdle, justNow, liveOthers, liveUndone, mayMind, mindedOf, nightAhead, oddsBetween, othersLike, purposeSoFar, sayOften, takes, tonight, undoneShare, type Eve, type Minded, type OtherWay } from './odds.ts';
import { countedBy, eases, helps, isCounted, sayPurpose, type Purpose } from './purpose.ts';
import type { Session } from './session.ts';
import { athome } from '../twists/past.ts';
import { lostCards, sayLost } from './why.ts';
import { nameIn } from './words.ts';
import { times } from './worth.ts';

/**
 * What is said of a habit, and there is nothing else, wherever it is said: over its cards, in the list, where several are left out, and in the morning. It is what most nights that begin like this
 * evening are with it, held against the same nights without it, everything else being as it is now.
 */

export interface Worth {
  /** How much better or worse they go with it. */
  odds: Odds;
  /** The same for each of them. */
  gains: readonly number[];
  /** What it does to what somebody minds more than any number, the dearest first. */
  minded: readonly Minded[];
  /** What became of what it was written for. */
  purpose?: Purpose | undefined;
  /** It does nothing on any of them. */
  idle: boolean;
  /** Of one that does nothing: whether it is called all the same, and when that was found out. */
  asked?: boolean;
  at?: Tick;
}
/** What to do about it. Each of them has been tried: one that says `rest` has been left out of all that there is now, and one that says `change` has another way in which it did more good. */
export type Word = 'leave' | 'rest' | 'change' | 'redo';
/** What it and others do to the same things in the same moment, on a night like this one. */
export interface Clash {
  /** Most of what it does is taken back at once: how often it does something, how often that is so, and which of the others does it most often, and how often. */
  undone?: { n: number; times: number; by: number; most: number };
  /** Those of whom that is so for its doing, whoever loses the most by it first. */
  undoes?: readonly { id: number; most: number }[];
}
export interface Verdict extends Worth, Clash {
  /** None for as long as that is not known. */
  word?: Word | undefined;
  way?: OtherWay | undefined;
  /** What there is against one that is to be redone. */
  why?: string;
  /** How often it has done something since the last evening. Undefined where nobody knows. */
  since?: number | undefined;
}

/** From so much on, of 1000, harm is worth doing something about. */
export const ACT = 20;
/** On so many nights what is to be done is tried, and on all but one it has to be right. Of 90 habits that did harm on three nights of four, 28 did good in the night to come and 15 over nine of them; of 31 that do on seven of eight, 4 and 2. */
export const SURE = 8;
/** No more than such a share of what a habit does may be taken back at once by another, or it is no way to write it, unless it was so before. */
const UNDONE = 0.25;
/** So many of those that do harm are gone through at a time. The next ones have their turn once something has been done about these. */
const FEW = 3;

/** More than such a share of what a habit does is most of it, and fewer times a night are not worth a word. */
const [MOSTLY, SOME] = [0.5, 4];

const NOTHING: Odds = { better: 0, by: 0, changes: [] };
const without = (habits: readonly Habit[], id: number): readonly Habit[] => habits.filter((x) => x.id !== id);

/** After so many nights that are the same without it no number can come of the others any more. */
const SAME = 2;
/** Lives those nights with it and without it. Where it is only for a list, no more of them than it takes to know that there is nothing to be said. */
export function* worthOf(game: Game, session: Session, habits: readonly Habit[], id: number, short = false): Generator<void, Worth> {
  const { life } = session;
  const seconds = nightAhead(session);
  const does = function* (on: Life): Generator<void, boolean> { yield* liveOthers(game, seconds, [{ life: on, habits }]); return askedOn(seconds, { life: on, habits }, id)!.did > 0; };
  let eve = tonight(game, session);
  yield* liveUndone(game, seconds, { life: eve, habits });
  // What somebody has done since the evening began may be just what it waits for.
  const idle = !(yield* does(eve)) && (eve.now === life.now || !(yield* does((eve = justNow(game, session)))));
  const asked = idle ? { asked: askedOn(seconds, { life: eve, habits }, id)!.asked > 0, at: life.now } : {};
  const [was, now]: [Eve, Eve] = [{ life: eve, habits: without(habits, id) }, { life: eve, habits }];
  const x = habits.find((y) => y.id === id)!;
  const purpose = (from: Eve, n?: number) => purposeSoFar(game, seconds, from, now, x, n);
  // One that never does anything changes nothing, unless the rules of this life count how often a habit is called.
  if (idle && life.twists.length === 0) return { odds: NOTHING, gains: [0, 0, 0, 0], minded: [], idle, ...asked, purpose: asItIs(game, session, habits, x, idle) };
  if (short) {
    yield* liveOthers(game, seconds, [was], SAME);
    const gains = gainsOf(seconds, was, now, SAME);
    if (gains.every((by) => Math.abs(by) < MOVED) && !mayMind(game, life, seconds, was, now, SAME) && !purpose(was, SAME)?.differs) return { odds: NOTHING, gains, minded: [], idle, ...asked, purpose: asItIs(game, session, habits, x, idle) };
  }
  const odds = asTold(life, yield* oddsBetween(game, seconds, was, now));
  return { odds, gains: gainsOf(seconds, was, now), minded: mindedOf(game, life, seconds, was, now), purpose: purpose(was), idle, ...asked };
}

/** What a habit is for, as it is on nights like this one with all of these: whichever of them is asked, this count is the same. Without one that is `idle` it is so as well, and of any other that is not known. */
function asItIs(game: Game, session: Session, habits: readonly Habit[], x: Pick<Habit, 'when' | 'dos'>, idle: boolean): Purpose | undefined {
  const eve: Eve = { life: tonight(game, session), habits };
  const purpose = purposeSoFar(game, nightAhead(session), eve, eve, x);
  return purpose && !idle ? { ...purpose, half: true } : purpose;
}
/** Whether what was counted for it is of other habits than there are now: then the count with it is another one than theirs. Those nights have been lived by then. */
function isOutdated(game: Game, session: Session, habits: readonly Habit[], x: Habit, { purpose, minded }: Worth): boolean {
  const eve: Eve = { life: tonight(game, session), habits };
  return (!!purpose && isCounted(purpose) && asItIs(game, session, habits, x, true)!.now !== purpose.now)
    || minded.some(({ of, often }) => !!of && !!often && often.now !== countOf(game, nightAhead(session), eve, of));
}
/** The same habit with its counts as they are by now. Its number stays, since the evening is the same one. */
function* recounted(game: Game, session: Session, habits: readonly Habit[], x: Habit, old: Worth, short = false): Generator<void, Worth> {
  // Nights take time: in a list, where it made no difference, it is only said how it is with the others.
  if (old.idle || (short && !old.purpose?.differs && old.minded.every((y) => !y.often))) return { ...old, purpose: asItIs(game, session, habits, x, old.idle) };
  const { purpose, minded } = yield* worthOf(game, session, habits, x.id, short);
  return { ...old, purpose, minded };
}

/** Whether these nights go better by enough for having the one set of habits in the place of the other, on twice as many of them, and nothing is lost by it that somebody minds. */
function* isSure(game: Game, session: Session, was: readonly Habit[], now: readonly Habit[]): Generator<void, Odds | undefined> {
  const { life } = session;
  const [eve, seconds] = [tonight(game, session), nightAhead(session)];
  const both: [Eve, Eve] = [{ life: eve, habits: was }, { life: eve, habits: now }];
  // Nobody goes on once a second night has spoken against it.
  for (let n = 2; n < SURE; n++) {
    yield* liveOthers(game, seconds, both, n);
    if (gainsOf(seconds, ...both, n).filter((by) => by < MOVED).length > 1) return undefined;
  }
  const odds = asTold(life, yield* oddsBetween(game, seconds, ...both, SURE));
  const good = gainsOf(seconds, ...both, SURE).filter((by) => by >= MOVED).length;
  return good >= SURE - 1 && odds.by >= ACT && !mindedOf(game, life, seconds, ...both, SURE).some((x) => !x.good) ? odds : undefined;
}
/** Whether it does so much harm that something may be done about it. */
export const doesHarm = ({ odds }: Pick<Worth, 'odds'>): boolean => odds.better < 0 && odds.by <= -ACT;
/** The one of a few other ways to write a habit that does the most good on those nights, where one does. */
function* betterWay(game: Game, session: Session, habits: readonly Habit[], x: Habit): Generator<void, { way: OtherWay; by: number } | undefined> {
  const { life } = session;
  const [eve, seconds] = [tonight(game, session), nightAhead(session)];
  const good: { way: OtherWay; now: readonly Habit[]; by: number }[] = [];
  for (const way of othersLike(game, life, { id: x.id, name: x.name, when: x.when, ifs: x.ifs, dos: x.dos })) {
    const now = withDraft({ ...life, habits: [...habits] }, way.draft);
    const both: [Eve, Eve] = [{ life: eve, habits }, { life: eve, habits: now }];
    yield* liveOthers(game, seconds, both, SAME);
    // Three of four have to be better.
    if (gainsOf(seconds, ...both, SAME).every((by) => by < MOVED)) continue;
    const odds = asTold(life, yield* oddsBetween(game, seconds, ...both));
    // What does good only by doing nothing is no better way, but a reason to let it rest.
    if (odds.better > 0 && odds.by >= ACT && !isMostlyIdle(seconds, both[1], x.id)) good.push({ way, now, by: odds.by });
  }
  // The best of many is the luckiest as well, so it is asked of more nights, and the next one after it.
  for (const { way, now } of good.sort((a, b) => b.by - a.by).slice(0, 2)) {
    const odds = yield* isSure(game, session, habits, now);
    if (odds && !isMostlyIdle(seconds, { life: eve, habits: now }, x.id, SURE) && (yield* undoneShare(game, seconds, { life: eve, habits: now }, x.id)) <= Math.max(UNDONE, yield* undoneShare(game, seconds, { life: eve, habits }, x.id))) return { way, by: odds.by };
  }
  return undefined;
}

/** What is to be done about a habit that does harm, or is worn, among these `habits`. `left` are those that it is left out of: those of them that are not to rest themselves. */
export function* wordFor(game: Game, session: Session, habits: readonly Habit[], x: Habit, worth: Worth, left = habits): Generator<void, { word: Word; way?: OtherWay | undefined }> {
  const rests = doesHarm(worth) ? yield* isSure(game, session, left, without(left, x.id)) : undefined;
  const better = yield* betterWay(game, session, habits, x);
  if (better && better.by > (rests?.by ?? 0)) return { word: 'change', way: better.way };
  return { word: rests ? 'rest' : 'leave' };
}

/** Whose work is taken back by whom among these `habits`, by their numbers. What each is worth may be known from before another one was changed, and then a night with them is still to be lived. */
export function* clashes(game: Game, session: Session, habits: readonly Habit[]): Generator<void, ReadonlyMap<number, Clash>> {
  const all = new Map<number, Clash>();
  for (const [id, { n, by }] of yield* liveUndone(game, nightAhead(session), { life: tonight(game, session), habits })) {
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
export const isKnownToHarm = (game: Game, session: Session, x: Habit): boolean => { const worth = courtOf(game, session).worth.get(keyOf(x)); return !!worth && doesHarm(worth); };

/** What is known of the habits of an evening. A habit keeps its worth while others are changed, so that nobody finds another number each time that they look. */
interface Court {
  worth: Map<string, Worth>;
  /** What is to be done, by habit, and who undoes whose work, and with which habits that was tried. */
  words: Map<string, { word: Word; way?: OtherWay | undefined } & Clash>;
  tried: string;
  /** Those that somebody looks into for another reason than the harm they do: see `looksInto`. */
  wanted: Set<string>;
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
  // One that says nothing of what they were written for is from before anybody asked, and one that goes by how often something came up from when that was still counted.
  const old = judged && !mine.has(judged) && isEvening(session.life, judged.at) && (judged.worth as [string, Worth][]).every(([, x]) => x.purpose && (isCounted(x.purpose) || !x.purpose.differs)) ? judged : undefined;
  const court: Court = { worth: new Map(old?.worth as [string, Worth][]), words: new Map(old?.words as [string, { word: Word }][]), tried: old?.tried ?? '', wanted: new Set() };
  // It is of the same evening for as long as it would have been with the page open.
  if (old) {
    began.set(court, old.at);
    mine.add(old);
  }
  courts.set(evening, court);
  return court;
}
const began = new WeakMap<Court, Tick>();
/** Has it kept with the life. */
function keep(session: Session, evening: Life, court: Court): void {
  session.judged = { at: began.get(court) ?? evening.now, worth: [...court.worth], words: [...court.words], tried: court.tried };
  mine.add(session.judged);
}
export const keyOf = ({ id, when, ifs, dos }: Pick<Habit, 'id' | 'when' | 'ifs' | 'dos'>): string => JSON.stringify([id, when, ifs, dos]);
const allOf = (habits: readonly Habit[]): string => habits.filter((x) => x.on).map(keyOf).join();
/** Has it found out what is to be done about this one, whether or not it does harm: the morning has asked, and nobody is to be told anything else of it. */
export const looksInto = (game: Game, session: Session, x: Habit): void => { courtOf(game, session).wanted.add(keyOf(x)); };
const worn = (x: Habit): number => Math.max(0, ...x.wear.map((_, i) => fray(x, i)));

/** Those of which it takes more nights to say what is to be done: the worst, and the one that is worn the most. */
function suspects({ worth, wanted }: Court, habits: readonly Habit[]): Habit[] {
  const awake = habits.filter((x) => x.on && !x.nature && worth.has(keyOf(x)));
  const asked = awake.filter((x) => wanted.has(keyOf(x)));
  const harm = awake.filter((x) => !asked.includes(x) && doesHarm(worth.get(keyOf(x))!)).sort((a, b) => worth.get(keyOf(a))!.odds.by - worth.get(keyOf(b))!.odds.by).slice(0, FEW);
  const old = awake.filter((x) => worn(x) > 0 && !harm.includes(x) && !asked.includes(x)).sort((a, b) => worn(b) - worn(a)).slice(0, 1);
  return [...asked, ...harm, ...old];
}

/** What is known by now of a habit as it is written. */
export function verdictOf(game: Game, session: Session, x: Habit): Verdict | undefined {
  const { habits } = session.life;
  const court = courtOf(game, session);
  const worth = x.on ? court.worth.get(keyOf(x)) : undefined;
  if (!worth) return undefined;
  // Nobody has to wait for the others where it is plain what is to be done.
  const found = court.tried === allOf(habits) ? { word: 'leave' as const, ...court.words.get(keyOf(x)) } : { word: x.nature || (worn(x) === 0 && !doesHarm(worth)) ? 'leave' as const : undefined };
  const why = found.word === 'leave' ? inTheWay(game, session, x) : undefined;
  const since = worth.idle && { since: session.since(x) };
  return why === undefined ? { ...worth, ...found, ...since } : { ...worth, ...since, word: 'redo', why };
}
/** What of a habit is not there any more, by the life in which it was looked for: that is asked of all of them each time that one more is known. */
const gone = new WeakMap<Life, Map<Habit, string>>();
/** Why there is something to do about a habit that does no harm: it goes on about something that is gone, or has been called again and again and never did anything. */
function inTheWay(game: Game, session: Session, x: Habit): string | undefined {
  const { life } = session;
  if (x.nature || !athome(life, x)) return undefined;
  const known = gone.get(life) ?? gone.set(life, new Map()).get(life)!;
  let lost = known.get(x);
  if (lost === undefined) known.set(x, (lost = lostCards(game, life, x).length > 0 ? sayLost(game, life, x) : ''));
  return lost || (inVain(life, x, session) ? `It was ${sayInVain(session, x)}.` : undefined);
}
/** Whether it is known of all of them. */
export const allJudged = (game: Game, session: Session): boolean => courtOf(game, session).tried === allOf(session.life.habits);
/** Of how many of them it is known what they are worth. */
export const judgedSoFar = (game: Game, session: Session): number => session.life.habits.filter((x) => x.on && courtOf(game, session).worth.has(keyOf(x))).length;

/** Finds out what each of them is worth, those of the page `own` first, and what is to be done. `tell` hears of each, and of nobody once all of it is known. */
export function* judgeAll(game: Game, session: Session, tell: (x?: Habit) => void, own?: string): Generator<void, void> {
  const { habits } = session.life;
  const [evening, court] = [tonight(game, session), courtOf(game, session)];
  const old = habits.some((x) => x.on && isStale(session, court.worth.get(keyOf(x))));
  if (court.tried === allOf(habits) && !old) return tell();
  yield* liveOthers(game, nightAhead(session), [{ life: evening, habits }]);
  for (const x of habits.filter((y) => y.on).sort((a, b) => Number(placeOf(b) === own) - Number(placeOf(a) === own))) {
    const known = court.worth.get(keyOf(x));
    const anew = !known || isStale(session, known);
    if (anew || isOutdated(game, session, habits, x, known)) {
      court.worth.set(keyOf(x), anew ? yield* worthOf(game, session, habits, x.id, true) : yield* recounted(game, session, habits, x, known, true));
      keep(session, evening, court);
    }
    tell(x);
  }
  const words: Court['words'] = new Map();
  // Several that do harm one by one may be making up for each other: each is left out of what is left without those before it.
  let left: readonly Habit[] = habits;
  for (const x of suspects(court, habits)) {
    const found = yield* wordFor(game, session, habits, x, court.worth.get(keyOf(x))!, left);
    words.set(keyOf(x), found);
    if (found.word === 'rest') left = without(left, x.id);
  }
  const clash = yield* clashes(game, session, habits);
  for (const x of habits) if (clash.has(x.id)) words.set(keyOf(x), { word: 'leave', ...words.get(keyOf(x)), ...clash.get(x.id) });
  [court.words, court.tried] = [words, allOf(habits)];
  keep(session, evening, court);
  tell();
}
/** Seconds after which one that had nothing to do is asked again: somebody may have said or promised just what it waits for. */
const ASKED = 60;
const isStale = ({ life }: Pick<Session, 'life'>, worth: Worth | undefined): boolean => !!worth?.idle && life.now - (worth.at ?? 0) > ASKED;
/** What a habit is worth as it is written, for whoever looks at it alone. Its number stays, whatever was changed beside it since, and what is found out is kept: once it is theirs the list says the same. */
export function* judgeOne(game: Game, session: Session, habits: readonly Habit[], x: Habit): Generator<void, Worth> {
  const court = courtOf(game, session);
  const known = court.worth.get(keyOf(x));
  // What was found out for the list alone may be of fewer nights than there are to be seen.
  const is = known && !isStale(session, known) && (known.idle || known.gains.length === OTHERS) ? known : undefined;
  if (is) yield* liveOthers(game, nightAhead(session), [{ life: tonight(game, session), habits }]);
  if (is && !is.purpose?.half && !isOutdated(game, session, habits, x, is)) return is;
  const worth = is ? yield* recounted(game, session, habits, x, is) : yield* worthOf(game, session, habits, x.id);
  court.worth.set(keyOf(x), worth);
  keep(session, tonight(game, session), court);
  return worth;
}
/** The same with what is to be done about it: what does harm is tried here as it is in the list. `tell` hears of it once it is known how much that is. */
export function* judgeWhole(game: Game, session: Session, habits: readonly Habit[], x: Habit, tell: (v: Verdict) => void = () => {}): Generator<void, Verdict> {
  const worth = yield* judgeOne(game, session, habits, x);
  tell(worth);
  return { ...worth, ...(yield* clashes(game, session, habits)).get(x.id), ...(doesHarm(worth) ? yield* wordFor(game, session, habits, x, worth) : { word: 'leave' as const }) };
}
/** Goes on with something a little in each frame, for as long as anybody wants to know. */
export function inFrames(work: Generator<void, void>, alive: () => boolean, budget = BUDGET): void {
  const frame = () => {
    if (!alive()) return;
    const until = performance.now() + budget;
    while (performance.now() < until) if (work.next().done) return;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** Those that something is to be done about, whichever does the most harm first, and those that never did anything after all that do some. */
export const toDo = (habits: readonly Habit[], verdict: (x: Habit) => Verdict | undefined): Habit[] => habits.flatMap((x) => { const v = verdict(x); return v?.word === undefined || v.word === 'leave' ? [] : [{ x, by: v.word === 'redo' ? 0 : v.odds.by }]; })
  .sort((a, b) => a.by - b.by).map(({ x }) => x);
/** How often one that has nothing to do on nights like this one has done something since the last evening, or, where nobody knows that, ever. */
const doneBy = ({ done }: Pick<Habit, 'done'>, { since }: Pick<Verdict, 'since'>): number => since ?? done;
/** Those that do nothing on nights like this one, and that nothing is to be done about: they take up room, and that is all. Whoever has done something since the last evening is none of them, nor is one that is only called with somebody there. */
export const idleOnes = (habits: readonly Habit[], verdict: (x: Habit) => Verdict | undefined): Habit[] => habits.filter((x) => { const v = x.nature ? undefined : verdict(x); return v?.word === 'leave' && v.idle && doneBy(x, v) === 0 && (v.asked !== false || x.done === 0); });

/** The number of a habit: what it does good by, or harm where that is worth doing something about. Of any other harm nobody is told. */
export const numberOf = ({ odds, word }: Pick<Verdict, 'odds' | 'word'>): string => (odds.better > 0 ? `+${points(odds.by)}` : odds.better < 0 && (word === 'rest' || word === 'change') ? `−${points(odds.by)}` : '');

/** What speaks for it, or with `way` below 0 against it, people before anything else, in a few words each. */
export function reasons(game: Game, { minded, odds }: Pick<Worth, 'minded' | 'odds'>, way: 1 | -1, own?: string, most = 1): string[] {
  const all = [...minded.filter((x) => x.good === way > 0).map((x) => x.say), ...sayFor(game, odds.changes, way, own, most)];
  return all.filter((x, i) => !all.some((y, j) => j < i && x.startsWith(y))).slice(0, most);
}

/** The card that is to be changed, and into what. */
function sayWay(game: Game, life: Life, x: Habit, { at, draft }: OtherWay): string {
  const [old, now] = [at < 0 ? '' : sayCard(game, life, x, at), sayCard(game, life, draft, at < 0 ? draft.ifs.length : at)];
  return quoted(at < 0 ? `Add “${now}”` : draft.ifs.length < x.ifs.length ? `Throw away “${old}”` : `Change “${old}” to “${now}”`);
}
/** Of one that there is nothing to be said for. What does harm on some nights and is not worth resting is nothing that anybody could act on. */
export const sayLittle = ({ odds }: Pick<Worth, 'odds'>): string => (odds.better === 0 && !odds.torn ? 'It changes little.' : 'Some nights are better with it, and some worse.');
/** Whether there is any good to be said of it. Less of what goes wrong is none where that is only so because there is less left to go wrong. */
export const isGood = (game: Game, { odds, minded, purpose }: Pick<Worth, 'odds' | 'minded' | 'purpose'>): boolean => odds.better > 0 || minded.some((x) => x.good) || (!!purpose && eases(game, purpose) && !doesHarm({ odds }));
/** So much of what nights are like beside what it is for. It is always said what there is without it, so that nobody has to ask which of the two is meant. */
export function sayBeside(game: Game, x: Pick<Habit, 'when' | 'dos'>, { minded, odds, purpose }: Pick<Worth, 'minded' | 'odds' | 'purpose'>, way: 1 | -1, most = 1): string {
  const told = purpose ? countedBy(purpose) : [];
  const mine = minded.filter((y) => y.good === way > 0 && !(y.of && told.includes(y.of))).slice(0, most);
  const often = mine.flatMap((y) => (y.often ? [sayOften(y.often, ' without it')] : []));
  const less = [...mine.flatMap((y) => y.else ?? []), ...sayFor(game, odds.changes.map((c) => ({ ...c, by: -c.by })), -way, placeOf(x), most)];
  const said = less.filter((y, i) => !less.some((z, j) => j < i && y.startsWith(z))).slice(0, most - often.length);
  return [...often, said.length > 0 && `Without it: ${said.join(', ')}.`].filter(Boolean).join(' ');
}
/** That most of what it does is taken back, and by whom. In `full` it is said as well where that is only so because the other one is asked later: then another turn is all that it takes. */
export function sayUndone(game: Game, life: Life, id: number, { undone }: Clash, full = false): string {
  if (!undone) return '';
  const { n, times, by, most } = undone;
  const [mine, who] = [id, by].map((y) => life.habits.find((x) => x.id === y));
  const later = full && mine && who && waitsLike(mine, who) && life.habits.indexOf(who) > life.habits.indexOf(mine);
  return `${times === n ? 'All' : 'Most'} of what it does is taken back in the same moment, ${times === n ? '' : `${times} of `}${n} times a night${who ? `, ${most === times ? '' : 'mostly '}by “${nameIn(game, life, who)}”` : ''}.${later ? ' That one is asked after it, and has the last word.' : ''}`;
}
/** That it does so to others, for whoever has opened it. */
export function sayUndoes(game: Game, life: Life, { undoes = [] }: Clash): string {
  const [first, ...more] = undoes.flatMap(({ id }) => { const x = life.habits.find((y) => y.id === id); return x ? [`“${nameIn(game, life, x)}”`] : []; });
  return first ? `It takes back most of what ${first} does, in the same moment${more.length > 0 ? `, and so it does with ${more.join(' and ')}` : ''}.` : '';
}
/** Whom somebody wants to see who has read of that, by their numbers. */
export const crossed = ({ undone, undoes = [] }: Clash): number[] => [...new Set([...(undone ? [undone.by] : []), ...undoes.map((x) => x.id)])].slice(0, FEW);
/** Those of which nothing comes because others undo it at once. */
export const undoneOnes = (game: Game, habits: readonly Habit[], verdict: (x: Habit) => Verdict | undefined): Habit[] => habits.filter((x) => { const v = verdict(x); return v?.word === 'leave' && !!v.undone && !isGood(game, v) && !v.purpose?.differs; });
/** The end of what counts for more than the other thing that is said. */
export const WEIGHS = ', and that weighs more.';
/** What is to be done about one that never did anything. */
export const REDO = 'Rewrite it, or let it rest.';
/** Of one that has nothing to do on nights like this one: that it had, or that nothing calls it, or that it is called and does nothing. That it never does anything is only said where it never has. */
function sayIdly(life: Life, x: Habit, v: Verdict): string {
  const [did, never] = [doneBy(x, v), x.done === 0];
  if (did > 0) return `It can stay. It has done something ${times(did)}${did < x.done && lastNight(life) ? ' since last evening' : ''}, and nothing on nights like this one.`;
  if (v.asked === false) return `${never ? 'Nothing hangs on it' : 'It can stay'}. Nothing calls it on nights like this one${!never ? `, but it has done something ${times(x.done)}` : x.heard === 0 ? ', and nothing ever has' : ', and it has never done anything'}.`;
  return `Nothing hangs on it. On nights like this one it ${v.asked ? 'is called and ' : ''}${never ? 'never does anything' : 'does nothing'}, and only takes up room.`;
}
/** What is to be done about a habit, what became of what it is for, and what else there is to it: `most` of that, and where what it is for is the same without it, one thing at least. `had` is what that comes to as the player has it now. */
export function sayVerdict(game: Game, life: Life, x: Habit, v: Verdict, most = 0, had?: Purpose): string {
  const mainly = v.purpose ? `${sayPurpose(game, life, v.purpose, had)} `.trimStart() : '';
  const why = (way: 1 | -1) => {
    const beside = sayBeside(game, x, v, way, Math.max(most, way > 0 && v.purpose && eases(game, v.purpose) ? 0 : 1));
    const helping = v.purpose ? helps(game, v.purpose) : way;
    // What speaks for the opposite of what is said here is not the first thing to be read, and it is said what weighs more. Whoever is to do without a habit reads first what that is good for.
    if (helping === way || (way > 0 && helping === 0)) return `${mainly}${beside}`.trim();
    if (helping === 0) return `${beside} ${mainly}`.trim();
    return beside ? `${beside.replace(/\.$/, WEIGHS)} ${mainly}` : `${mainly}All in all most nights are ${v.odds.better > 0 ? 'better' : 'worse'} with it${WEIGHS}`;
  };
  const undone = sayUndone(game, life, x.id, v, most > 0);
  // Whoever has opened it reads whose work it crosses, and who crosses its own.
  const also = most > 0 ? ` ${undone} ${sayUndoes(game, life, v)}` : '';
  const said = (): string => {
    if (v.word === undefined) return `${mainly}You try what is to be done about it.`;
    if (v.word === 'rest') return `Let it rest. ${why(-1)}${also}`;
    if (v.word === 'change') return `${sayWay(game, life, x, v.way!)}.${most > 0 ? ` ${mainly}${also}` : ''}`;
    if (v.word === 'redo') return `${REDO}${v.why ? ` ${v.why}` : ''}`;
    if (isGood(game, v)) return `Keep it. ${why(1)}${also}`;
    // What it is for is not the same without it, and that comes to nothing by itself.
    if (v.purpose?.differs) return `It can stay. ${mainly}${also}`;
    // That nothing comes of it has a reason, and there is no need for another one.
    if (undone) return `Nothing hangs on it. ${undone}${most > 0 ? ` ${sayUndoes(game, life, v)}` : ''}`;
    if (v.idle) return `${sayIdly(life, x, v)}${also}`;
    return `Nothing hangs on it. ${mainly}${also}`;
  };
  return said().replace(/ {2,}/g, ' ').trim();
}

/** What a hand would find to do about all of them, in one line. */
export function sayAll(game: Game, session: Session): string {
  const all = session.life.habits.filter((x) => x.on);
  if (!allJudged(game, session)) return `You go through nights like this one, each time without one of them. ${judgedSoFar(game, session)} of ${all.length}.`;
  const count = (word: Word) => all.filter((x) => verdictOf(game, session, x)?.word === word).length;
  const [rest, change, redo] = [count('rest'), count('change'), count('redo')];
  if (rest + change + redo === 0) return all.length === 1 ? 'It can stay as it is.' : 'All of them can stay as they are.';
  const them = (n: number) => (all.length === 1 ? 'it' : n === 1 ? 'one of them' : `${n} of them`);
  const what = [rest > 0 && `let ${them(rest)} rest`, change > 0 && `change ${them(change)}`, redo > 0 && `rewrite ${them(redo)}, or let ${redo === 1 ? 'it' : 'them'} rest`].filter(Boolean).join(', and ');
  return `${what[0]!.toUpperCase()}${what.slice(1)}.${rest + change + redo < all.length ? ' The others can stay as they are.' : ''}`;
}

/** What a habit takes of ennui, for the list: what it took in the last night, where all of that is still remembered, or else what it takes. */
export function sayTakes(game: Game, life: Life, { id, dos }: Pick<Habit, 'id' | 'dos'>): string {
  const [night, { any, n }] = [lastNight(life), takes(game, life, dos)];
  const all = night && (life.spent.length < REMEMBERED || life.spent[0]!.at <= night.from) ? life.spent.filter((x) => x.by === id && x.at > night.from && x.at <= night.to).reduce((sum, x) => sum + x.n, 0) : 0;
  return all > 0 ? `Took ${all} ennui last night` : !any ? '' : n > 0 ? `Takes ${n} ennui at a time` : 'Takes ennui';
}
