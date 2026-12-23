import { MOVED, withDraft } from '../core/again.ts';
import { quoted, sayTale } from '../core/chronicle.ts';
import { lastNight } from '../core/evening.ts';
import { fray, SPENT as REMEMBERED, type Game } from '../core/game.ts';
import { placeOf, waitsLike } from '../core/habits.ts';
import { ACT, OTHERS, SURE, type Odds } from '../core/odds.ts';
import type { Judged } from '../core/save.ts';
import type { Habit, Life, Tale, Tick } from '../core/types.ts';
import { BUDGET, points, sayFor } from './again.ts';
import { sayCard } from './habits.ts';
import { inVain, sayInVain } from './invain.ts';
import { changedAt } from './moment.ts';
import { askedOn, asTold, countOf, gainsOf, isEvening, isLuck, isMostlyIdle, justNow, knownOdds, liveOthers, liveUndone, mayMind, mindedOf, nightAhead, oddsBetween, othersLike, purposeSoFar, sayOften, takes, tonight, undoneShare, type Eve, type Minded, type OtherWay } from './odds.ts';
import { countedBy, helps, isCounted, outweighs, sayPurpose, type Purpose } from './purpose.ts';
import type { Session } from './session.ts';
import { childOf } from '../twists/children.ts';
import { athome } from '../twists/past.ts';
import { happenedIn } from '../twists/telling.ts';
import { lostCards, sayLost } from './why.ts';
import { capital, nameIn } from './words.ts';
import { times } from './worth.ts';

/**
 * What is said of a habit, and there is nothing else, wherever it is said: over its cards, in the list, where several are left out, and in the morning. It is what most nights that begin like this
 * evening are with it, held against the same nights without it, everything else being as it is now.
 *
 * No sentence here can contradict its number or another one, since all of them are made from the same `Verdict` in one place (`sayVerdict`): `side` says which way it goes, whatever speaks for that stands first, and whatever speaks against it
 * comes after what outweighs it, and is told as that. What does not go the same way on every night speaks for nothing.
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
}
export interface Verdict extends Worth, Clash {
  /** None for as long as that is not known. */
  word?: Word | undefined;
  way?: Way | undefined;
  /** By how much most nights are better once that is done, of 1000. */
  by?: number;
  /** What there is against one that is to be redone. */
  why?: string;
  /** What its own place has said against it since the last evening, where it does more good than that all the same. */
  blamed?: string;
  /** How often it has done something since the last evening. Undefined where nobody knows. */
  since?: number | undefined;
}

/** No more than such a share of what a habit does may be taken back at once by another, or it is no way to write it, unless it was so before. */
const UNDONE = 0.25;
/** So many of those that do harm are gone through at a time. The next ones have their turn once something has been done about these. */
const FEW = 3;

/** More than such a share of what a habit does is most of it, and fewer times a night are not worth a word. */
const [MOSTLY, SOME] = [0.5, 4];

const NOTHING: Odds = { better: 0, by: 0, changes: [] };
const LUCK: Odds = { ...NOTHING, torn: true };
const without = (habits: readonly Habit[], id: number): readonly Habit[] => habits.filter((x) => x.id !== id);

/** After so many nights it can be known already that no number can come of the others any more. */
const SAME = 2;
/** Whether what it is for may still turn out to be another number without it: it has gone the same way on each of the nights so far, by as much as is worth a word. */
const mayDiffer = (x: Purpose | undefined): boolean => !!x?.steady && Math.abs(x.now - x.was) * 4 >= Math.max(x.now, x.was, 1);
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
  if (idle && life.twists.length === 0) return { odds: { ...NOTHING, nights: OTHERS }, minded: [], idle, ...asked, purpose: asItIs(game, session, habits, x, idle) };
  if (short) for (let n = SAME; n < OTHERS; n++) {
    yield* liveOthers(game, seconds, [was], n);
    const gains = gainsOf(seconds, was, now, n);
if (isLuck(seconds, was, now, n) && !mayMind(game, life, seconds, was, now, n) && !mayDiffer(purpose(was, n))) return { odds: gains.every((by) => Math.abs(by) < MOVED) ? NOTHING : LUCK, minded: [], idle, ...asked, purpose: asItIs(game, session, habits, x, idle) };
  }
  const odds = asTold(life, yield* oddsBetween(game, seconds, was, now));
  // Whatever is counted is counted on the nights of this evening, also where a habit has something to do only since a moment ago: the same evening has the same number, whoever asks and with whichever words.
  if (eve !== tonight(game, session)) return { odds, minded: [], idle, ...asked, purpose: asItIs(game, session, habits, x, true) };
  return { odds, minded: mindedOf(game, life, seconds, was, now), purpose: purpose(was), idle, ...asked };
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
  return odds.better > 0 && odds.by >= ACT && !mindedOf(game, life, seconds, ...both, SURE).some((x) => !x.good) ? odds : undefined;
}
/** Whether it does so much harm that something may be done about it. */
export const doesHarm = ({ odds }: Pick<Worth, 'odds'>): boolean => odds.better < 0 && odds.by <= -ACT;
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
function* betterWay(game: Game, session: Session, habits: readonly Habit[], x: Habit, ways: readonly Way[]): Generator<void, { way: Way; by: number } | undefined> {
  const { life } = session;
  const [eve, seconds] = [tonight(game, session), nightAhead(session)];
  const good: { way: Way; now: readonly Habit[]; by: number }[] = [];
  for (const way of ways) {
    const now = withDraft({ ...life, habits: [...habits] }, way.draft);
    const both: [Eve, Eve] = [{ life: eve, habits }, { life: eve, habits: now }];
    yield* liveOthers(game, seconds, both, SAME);
    // Two that say no are too many.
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

/** What is to be done, and what it does where more nights than before have had to be asked for that. */
export interface Found {
  word: Word;
  way?: Way | undefined;
  /** By how much nights are better like that, of 1000. */
  by?: number;
  odds?: Odds;
}
/** What is to be done about a habit that does harm, is worn or has been complained of, among these `habits`. `left` are those that it is left out of: those of them that are not to rest themselves. With `family` nobody asks for more than whether its child knows better. */
export function* wordFor(game: Game, session: Session, habits: readonly Habit[], x: Habit, worth: Worth, left = habits, family = false): Generator<void, Found> {
  const { life } = session;
  const rests = doesHarm(worth) ? yield* isSure(game, session, left, without(left, x.id)) : undefined;
  const child = itsChild(life, x);
  const better = yield* betterWay(game, session, habits, x, [...(child ? [child] : []), ...(family ? [] : othersLike(game, life, { id: x.id, name: x.name, when: x.when, ifs: x.ifs, dos: x.dos }))]);
  if (better && better.by > (rests?.by ?? 0)) return { word: 'change', ...better };
  if (rests) return { word: 'rest', by: rests.by };
  if (!doesHarm(worth)) return { word: 'leave' };
  // Four nights have spoken against it, and those after them have not. Then it was luck, unless it is left for the sake of something that somebody minds.
  const eve = tonight(game, session);
  yield* liveOthers(game, nightAhead(session), [{ life: eve, habits }, { life: eve, habits: without(habits, x.id) }], SURE);
  const odds = asTold(life, knownOdds(nightAhead(session), { life: eve, habits: without(habits, x.id) }, { life: eve, habits }, SURE)!);
  return { word: 'leave', odds: odds.better < 0 ? odds : LUCK };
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
  words: Map<string, Found & Clash>;
  tried: string;
  /** Those that somebody looks into for a reason of their own: see `looksInto`. */
  asked: Set<string>;
  /** What comes of waking several at once, by their numbers: what has been said of that stays said for the evening. */
  waking: Map<string, Odds>;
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
  // One that says nothing of what they were written for is from before anybody asked, one that goes by how often something came up from when that was still counted, and one that has what each night came to from when three of four were enough.
  const old = judged && !mine.has(judged) && isEvening(session.life, judged.at) && (judged.worth as [string, Worth][]).every(([, x]) => x.purpose && (isCounted(x.purpose) || !x.purpose.differs) && !('gains' in x)) ? judged : undefined;
  const court: Court = { worth: new Map(old?.worth as [string, Worth][]), words: new Map(old?.words as [string, Found][]), tried: old?.tried ?? '', asked: new Set(), waking: new Map() };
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
const worn = (x: Habit): number => Math.max(0, ...x.wear.map((_, i) => fray(x, i)));

/** Has it found out what is to be done about a habit, whatever it is worth: something else speaks of it already, and is to say the same. */
export const looksInto = (game: Game, session: Session, x: Habit): void => { courtOf(game, session).asked.add(keyOf(x)); };
/** Those of which it takes more nights to say what is to be done: whoever is asked about, the worst, and the one that is worn the most. */
function suspects({ worth, asked }: Court, habits: readonly Habit[]): Habit[] {
  const awake = habits.filter((x) => x.on && !x.nature && worth.has(keyOf(x)));
  const first = awake.filter((x) => asked.has(keyOf(x)));
  const harm = awake.filter((x) => !first.includes(x) && doesHarm(worth.get(keyOf(x))!)).sort((a, b) => worth.get(keyOf(a))!.odds.by - worth.get(keyOf(b))!.odds.by).slice(0, FEW);
  const old = awake.filter((x) => worn(x) > 0 && !first.includes(x) && !harm.includes(x)).sort((a, b) => worn(b) - worn(a)).slice(0, 1);
  return [...first, ...harm, ...old];
}
/** What is known by now of a habit as it is written. */
export function verdictOf(game: Game, session: Session, x: Habit): Verdict | undefined {
  const { habits } = session.life;
  const court = courtOf(game, session);
  const worth = x.on ? court.worth.get(keyOf(x)) : undefined;
  if (!worth) return undefined;
  // Nobody has to wait for the others where it is plain what is to be done.
  const known = court.tried === allOf(habits);
  const found = known ? { word: 'leave' as const, ...court.words.get(keyOf(x)) } : { word: x.nature || (worn(x) === 0 && !doesHarm(worth)) ? 'leave' as const : undefined };
  const since = worth.idle && { since: session.since(x) };
  const v = settled({ ...worth, ...found, ...since });
  const why = v.word === 'leave' ? inTheWay(game, session, x) : undefined;
  if (why !== undefined) return { ...v, word: 'redo', why };
  const tale = v.word === 'leave' && !x.nature ? complaintOf(game, session, x) : undefined;
  const said = tale && `The ${game.pastimes.get(tale.p)!.name} has complained of it: “${sayTale(tale, game.pastimes)}”`;
  return !said ? v : side(game, v) > 0 ? { ...v, blamed: said } : { ...v, word: 'redo', why: said };
}
/** One of which nothing is left has no number and makes no difference: whatever nights are better or worse by with it is not its doing. */
export const settled = (v: Verdict): Verdict => (v.undone && v.undone.times === v.undone.n ? { ...v, odds: LUCK, minded: [], ...(v.purpose && { purpose: { ...v.purpose, was: v.purpose.now, differs: false } }) } : v);

/** What a place says of something that was done there is worth so much at least, where it is a complaint. */
const COMPLAINS = 5;
const complaints = new WeakMap<Life, ReadonlyMap<number, Tale>>();
/**
 * What a place has said against something that a habit did as it is written now, since the last evening: it was told in the very moment in which the habit did it for nothing, and that is so of the last time that it did anything, and of at least half of the last few.
 * Of several of which the same is said it is the one of which it was said last.
 */
export function complaintOf(game: Game, session: Session, { id }: Pick<Habit, 'id'>): Tale | undefined {
  const { life } = session;
  let all = complaints.get(life);
  if (!all) {
    const since = lastNight(life)?.from ?? 0;
    const tales = [...life.lately, ...[life.story, lastNight(life)].flatMap((story) => (story ? happenedIn(game.pastimes, life, story).flat().map(({ t }) => t) : []))];
    const kinds = new Map<string, { id: number; t: Tale }>();
    for (const x of life.habits) {
      const did = x.calls.filter((c) => c.by === undefined && !c.asked && (c.card === 0 || c.card > x.ifs.length));
      const vain = did.filter((c) => c.card > 0 && c.at >= Math.max(since, x.made));
      if (!x.on || vain.at(-1) !== did.at(-1) || vain.length * 2 < did.length) continue;
      const t = tales.findLast((y) => y.h === x.id && vain.some((c) => c.at === y.at && c.card === y.card) && y.w >= 1 && !!game.pastimes.get(y.p)?.tales[y.kind]?.bad && weighs(tales, y) >= COMPLAINS);
      const kind = t && `${t.p}.${t.kind}`;
      if (kind && !(kinds.get(kind)?.t.at! > t.at)) kinds.set(kind, { id: x.id, t });
    }
    complaints.set(life, (all = new Map([...kinds.values()].map((y) => [y.id, y.t]))));
  }
  return all.get(id);
}
/** What its kind weighs when it is told for the first time: each of its like weighs less. */
const weighs = (tales: readonly Tale[], t: Tale): number => Math.max(...tales.filter((y) => y.p === t.p && y.kind === t.kind).map((y) => y.w));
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
  // Whoever has a child that knows better hears of that, and of no other child.
  for (const x of habits) if (x.on && !words.has(keyOf(x)) && itsChild(session.life, x) && !court.worth.get(keyOf(x))?.idle) words.set(keyOf(x), yield* wordFor(game, session, habits, x, court.worth.get(keyOf(x))!, left, true));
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
  const is = known && !isStale(session, known) && (known.idle || known.odds.nights) ? known : undefined;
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
  return settled({ ...worth, ...(yield* clashes(game, session, habits)).get(x.id), ...(doesHarm(worth) ? yield* wordFor(game, session, habits, x, worth) : { word: 'leave' as const }) });
}
/** What comes of waking these all at once. It stays said for the evening, whatever is changed beside them, like the number of a habit. */
export function* ifAwake(game: Game, session: Session, all: readonly Habit[]): Generator<void, Odds> {
  const [{ life }, { waking }] = [session, courtOf(game, session)];
  const key = all.map(keyOf).join();
  const known = waking.get(key);
  if (known) return known;
  const eve = tonight(game, session);
  const odds = asTold(life, yield* oddsBetween(game, nightAhead(session), { life: eve, habits: life.habits }, { life: eve, habits: life.habits.map((x) => (all.includes(x) ? { ...x, on: true } : x)) }));
  waking.set(key, odds);
  return odds;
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
export const numberOf = ({ odds, word }: Pick<Verdict, 'odds' | 'word'>): string => (odds.better > 0 ? `+${points(odds.by)}` : doesHarm({ odds }) && (word === 'rest' || word === 'change') ? `−${points(odds.by)}` : '');

/** What speaks for it, or with `way` below 0 against it, people before anything else, in a few words each. */
export function reasons(game: Game, { minded, odds }: Pick<Worth, 'minded' | 'odds'>, way: 1 | -1, own?: string, most = 1): string[] {
  const all = [...minded.filter((x) => x.good === way > 0).map((x) => x.say), ...sayFor(game, odds.changes, way, own, most)];
  return all.filter((x, i) => !all.some((y, j) => j < i && x.startsWith(y))).slice(0, most);
}

/** The card that is to be changed, and into what. */
function sayWay(game: Game, life: Life, x: Habit, { at, draft, child }: Way): string {
  const [old, now] = [at < 0 ? '' : sayCard(game, life, x, at), sayCard(game, life, draft, at < 0 ? draft.ifs.length : at)];
  const [more, less] = [at < 0, draft.ifs.length < x.ifs.length];
  return quoted(child ? `Let its child have its way: ${more ? `it adds “${now}”` : less ? `it does without “${old}”` : `“${now}”, and not “${old}”`}` : more ? `Add “${now}”` : less ? `Throw away “${old}”` : `Change “${old}” to “${now}”`);
}
/** Of one that there is nothing to be said for. What does harm on some nights and is not worth resting is nothing that anybody could act on. */
export const sayLittle = ({ odds }: Pick<Worth, 'odds'>): string => (odds.torn || odds.better !== 0 ? 'Some nights are better with it, and some worse.' : 'It changes little.');
/** Which way it goes with a habit: there is good to be said of it (1), it does harm (-1), or neither. Fewer of what goes wrong is no good where there is only less left to go wrong. */
export function side(game: Game, { odds, minded, purpose, word }: Pick<Verdict, 'odds' | 'minded' | 'purpose' | 'word'>): -1 | 0 | 1 {
  if (word === 'rest') return -1;
  if (odds.better > 0 || minded.some((x) => x.good)) return 1;
  return doesHarm({ odds }) ? -1 : purpose && helps(game, purpose) > 0 ? 1 : 0;
}
/** Whether there is any good to be said of it. */
export const isGood = (game: Game, v: Pick<Verdict, 'odds' | 'minded' | 'purpose'>): boolean => side(game, v) > 0;
/** So much of what nights are like beside what it is for. It is always said what there is without it, so that nobody has to ask which of the two is meant. With `much` it is said how much that is as well. */
export function sayBeside(game: Game, x: Pick<Habit, 'when' | 'dos'>, { minded, odds, purpose }: Pick<Worth, 'minded' | 'odds' | 'purpose'>, way: 1 | -1, most = 1, much = false): string {
  const told = purpose ? countedBy(purpose) : [];
  const mine = minded.filter((y) => y.good === way > 0 && !(y.of && told.includes(y.of))).slice(0, most);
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
/** Of one that has nothing to do on nights like this one: that it had, or that nothing calls it, or that it is called and does nothing. That it never does anything is only said where it never has. */
function sayIdly(life: Life, x: Habit, v: Verdict): string {
  const [did, never] = [doneBy(x, v), x.done === 0];
  if (did > 0) return `It can stay. It has done something ${times(did)}${did < x.done && lastNight(life) ? ' since last evening' : ''}, and nothing on nights like this one.`;
  if (v.asked === false) return `${never ? 'Nothing hangs on it' : 'It can stay'}. Nothing calls it on nights like this one${!never ? `, but it has done something ${times(x.done)}` : x.heard === 0 ? ', and nothing ever has' : ', and it has never done anything'}.`;
  return `Nothing hangs on it. On nights like this one it ${v.asked ? 'is called and ' : ''}${never ? 'never does anything' : 'does nothing'}, and only takes up room.`;
}
/** So much better or worse, all in all. */
const allInAll = ({ odds: { better, by } }: Pick<Worth, 'odds'>): string => `All in all most nights are ${better > 0 ? 'better' : 'worse'} with it, by ${points(by)}.`;
/**
 * What nights are with a habit and without it, in the order in which it counts: first what speaks for `way`, which is the way it goes. What it is for comes first of that. Where that speaks for the opposite it comes last, after what outweighs it and how much that is.
 * `most` is how much else is told, and with 0 only what it takes. `had` is what it is for as the player has it now, and `tries` that somebody tries words on it.
 */
export function sayFacts(game: Game, life: Life, x: Pick<Habit, 'when' | 'dos'>, v: Verdict, most = 0, had?: Purpose, tries = !!had): string {
  const [way, helping] = [side(game, v), v.purpose ? helps(game, v.purpose) : 0];
  const mainly = v.purpose ? sayPurpose(game, life, v.purpose, had, tries) : '';
  if (way === 0) return helping < 0 ? `All in all it comes to the same, but for this: ${mainly[0]!.toLowerCase()}${mainly.slice(1)}` : mainly;
  const beside = sayBeside(game, x, v, way, Math.max(most, helping === way ? 0 : 1), helping === -way);
  // Something that somebody minds can keep one that does harm all in all.
  const dearly = way > 0 && doesHarm(v) ? outweighs(beside || mainly, allInAll(v)) : '';
  if (helping === way) return `${mainly} ${dearly || beside}`.trim();
  if (helping === -way) return outweighs(dearly || beside || allInAll(v), mainly);
  // What it makes no difference to is news only to whoever has opened it.
  return `${dearly || beside} ${most > 0 || !beside ? mainly : ''}`.trim();
}
/** What is to be done about a habit, and why. `most` is how much of that is told beside what it takes: nothing in a list. */
export function sayVerdict(game: Game, life: Life, x: Habit, v: Verdict, most = 0, had?: Purpose): string {
  const [way, facts, undone] = [side(game, v), sayFacts(game, life, x, v, most, had), sayUndone(game, life, x.id, v, most > 0)];
  // Whoever has opened it reads whose work it crosses, and who crosses its own.
  const also = most > 0 ? `${undone} ${sayUndoes(game, life, v)}` : '';
  const said = (): string => {
    if (v.word === undefined) return doesHarm(v) || !facts ? 'You try what is to be done about it.' : `${facts} You try what is to be done about it.`;
    if (v.word === 'rest') return `Let it rest. ${facts} ${also}`;
    if (v.word === 'change') return `${sayWay(game, life, x, v.way!)}.${v.by ? ` Most nights are better like that, by ${points(v.by)}.` : ''} ${most > 0 ? `${(way === 0 && !v.purpose?.differs) || (way > 0 && doesHarm(v)) ? '' : facts} ${also}` : ''}`;
    if (v.word === 'redo') return `${REDO} ${v.why ?? ''}`;
    if (v.blamed) return `Keep it all the same. ${facts} ${v.blamed} ${also}`;
    if (way > 0) return `Keep it. ${facts} ${also}`;
    // Of those that do harm only the worst are gone through at a time, and nobody can lay what they do not notice to rest.
    if (way < 0) return `${x.nature ? 'It had better be broken.' : 'There are others to see to first.'} ${facts} ${also}`;
    // That nothing comes of it has a reason, and there is no need for another one.
    if (undone) return `${v.undone!.times === v.undone!.n ? 'Nothing' : 'Little'} comes of it. ${undone} ${most > 0 ? sayUndoes(game, life, v) : ''}`;
    if (v.idle) return `${sayIdly(life, x, v)} ${also}`;
    // What it is for goes worse with it, and nothing else speaks for it or against it.
    if (v.purpose?.differs) return `${helps(game, v.purpose) < 0 ? '' : 'It can stay. '}${facts} ${also}`;
    return `Nothing hangs on it. ${most > 0 ? facts : ''} ${also}`;
  };
  return quoted(said().replace(/ {2,}/g, ' ').trim());
}

/** What a hand would find to do about all of them, in one line. */
export function sayAll(game: Game, session: Session): string {
  const all = session.life.habits.filter((x) => x.on);
  if (!allJudged(game, session)) return `You go through nights like this one, each time without one of them. ${judgedSoFar(game, session)} of ${all.length}.`;
  const verdict = (x: Habit) => verdictOf(game, session, x);
  const count = (word: Word) => all.filter((x) => verdict(x)?.word === word).length;
  const [rest, change, redo] = [count('rest'), count('change'), count('redo')];
  const [vain, blamed] = [undoneOnes(game, all, verdict).length, all.filter((x) => verdict(x)?.blamed).length];
  const them = (n: number) => (all.length === 1 ? 'it' : n === 1 ? 'one of them' : `${n} of them`);
  const what = [rest > 0 && `let ${them(rest)} rest`, change > 0 && `change ${them(change)}`, redo > 0 && `rewrite ${them(redo)}, or let ${redo === 1 ? 'it' : 'them'} rest`].filter(Boolean).join(', and ');
  const [n, others] = [rest + change + redo, all.length - rest - change - redo - vain];
  const waits = all.some((x) => { const v = verdict(x); return !x.nature && v?.word === 'leave' && side(game, v) < 0; });
  return [n > 0 && `${capital(what)}.`, vain > 0 && `Little comes of ${them(vain)}, since others take it back at once.`, blamed > 0 && `There have been complaints about ${them(blamed)}, and ${blamed === 1 ? 'it does' : 'they do'} more good than that.`,
    others > 0 && (n + vain > 0 ? `The other${others === 1 ? '' : 's'} can ${waits ? 'wait' : `stay as ${others === 1 ? 'it is' : 'they are'}`}.` : all.length === 1 ? 'It can stay as it is.' : 'All of them can stay as they are.')].filter(Boolean).join(' ');
}

/** What a habit takes of ennui, for the list: what it took in the last night, where all of that is still remembered, or else what it takes. */
export function sayTakes(game: Game, life: Life, { id, dos }: Pick<Habit, 'id' | 'dos'>): string {
  const [night, { any, n }] = [lastNight(life), takes(game, life, dos)];
  const all = night && (life.spent.length < REMEMBERED || life.spent[0]!.at <= night.from) ? life.spent.filter((x) => x.by === id && x.at > night.from && x.at <= night.to).reduce((sum, x) => sum + x.n, 0) : 0;
  return all > 0 ? `Took ${all} ennui last night` : !any ? '' : n > 0 ? `Takes ${n} ennui at a time` : 'Takes ennui';
}
