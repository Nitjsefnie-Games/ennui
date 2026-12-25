import type { Game } from '../core/game.ts';
import { nameOf, placeOf, titleOf, waitsLike } from '../core/habits.ts';
import { gain, MOVED, withDraft, type Night } from '../core/again.ts';
import { ACT } from '../core/odds.ts';
import type { Habit, HabitDraft, Life } from '../core/types.ts';
import { variants } from '../core/vary.ts';
import { nightsOf, points } from './again.ts';
import { rivalOf, type Rival } from './family.ts';
import { sayCard } from './habits.ts';
import { isMostlyIdle, nightAhead, nightsSoFar, liveOthers, oddsBetween, othersLike, tonight, twinOf, type Eve, type OtherWay } from './odds.ts';
import { giversIn, sayGivers } from './inname.ts';
import { changedAt } from './moment.ts';
import type { Session } from './session.ts';
import { advises, isAdvised, isSure, judgeOne, lasts, looksInto, onLastEve, sayAlso, sayTurnedBack, isWorth, weightOf, wordFor, type Found, type Turned, type Verdict, type Word, type Worth } from './verdict.ts';
import { capital, listed, nameIn, sayWhen } from './words.ts';
import { isAgainst, sayMuch, sayWished, wishBetween, type Wished } from './wish.ts';
import { goAnotherWay, keyOf, times, type Book } from './worth.ts';

/** The best there is to do about a habit that something went wrong with: what its child would do, or what is said of it anywhere else. */
export interface Answer {
  worth: Worth;
  /** `child`: whoever lay awake beside it does better. `leave`: nothing that came to mind does. */
  word: Word | 'child';
  child?: Rival;
  way?: OtherWay | undefined;
  /** It is the way that somebody had it until last evening. */
  turned?: Turned | undefined;
  /** The habit that it is to be done about, where that is another one that had a hand in it. */
  of?: Habit;
  /** How much better most nights are for it, of 1000. */
  by: number;
  /** What comes of it for what is wanted most: where it does anything for that, it is done for that. */
  wish?: Wished | undefined;
  /** What it costs all in all on most nights, where it is done for what is wanted. */
  costs?: number;
  /** How often the thing happened that night, and how often it would have like that. */
  was: number;
  then: number;
  /** What would have done it, of one that did nothing all night, where most nights are no better for that. */
  named?: string;
  /** Only that night is better for it, by so much: other nights do not agree, or come to the same (`torn`). */
  once?: { by: number; torn: boolean };
  /** What was tried, where nothing helped: other ways to write it, other numbers on it and on others, and how many habits were left out. */
  tried?: { ways: number; numbers: number; out: number };
  /** Where nothing helps against this: what the page of habits says is to be done about it all the same, for most nights. */
  own?: Found;
  /** How often it would have happened that night without the habit, where that is less often and the night was no better for it. */
  spared?: number;
}
const often = (kinds: readonly string[], { counts }: Pick<NonNullable<Book['was']>, 'counts'>): number => kinds.reduce((n, x) => n + (counts[x] ?? 0), 0);

/** Whether there is less of it on nights to come as well: what one night had less of is luck as often as not, and nobody is told to do something against a trouble that makes more of it. */
function* isLess(game: Game, kinds: readonly string[], seconds: number, both: readonly [Eve, Eve]): Generator<void, boolean> {
  yield* liveOthers(game, seconds, both);
  const sum = (k: 0 | 1) => nightsSoFar(seconds, ...both).reduce((n, pair) => n + often(kinds, pair[k]), 0);
  return sum(1) < sum(0);
}
/** So many habits are gone through, and so many of the ways that did that night good are tried on others. */
const HABITS = 3;
const HELPED = 2;
/** The one that it is about, and those after it that are gone through. */
export const byTurn = (h: Habit, others: readonly Habit[]): Habit[] => [h, ...others.filter((x) => x.id !== h.id)].slice(0, HABITS);
/** What somebody would try first who has that night before them: every number on the cards of those that had a hand in it, a step up and a step down, and each of them left out. That night says which of it is worth asking other nights about. */
function* atHand(game: Game, session: Session, book: Book, all: readonly Habit[], kinds: readonly string[], worth: Worth): Generator<void, { found?: Answer; numbers: number; out: number; spared?: number }> {
  const [{ life }, left, night, was] = [session, session.left!, book.was!, often(kinds, book.was!)];
  const tries = all.flatMap(({ id }): { x: Habit; way?: OtherWay; habits: readonly Habit[] }[] => {
    const [old, x] = [left.habits, life.habits].map((of) => of.find((y) => y.id === id));
    if (!old?.on || !x?.on || x.nature || x.made >= night.to) return [];
    const numbers = variants(game.pastimes, life, x, { signals: [], senses: [] }).filter((v) => v.card > 0 && v.card <= x.ifs.length && v.draft.ifs.length === x.ifs.length);
    return [...numbers.map((v) => ({ x, way: { at: v.card, draft: v.draft }, habits: withDraft(left, v.draft) })), { x, habits: left.habits.filter((y) => y.id !== x.id) }];
  });
  const good: ((typeof tries)[number] & { by: number; then: number })[] = [];
  let spared: number | undefined;
  for (const one of tries) {
    const [other] = (yield* nightsOf(game, left, night.to, [one.habits], night)) as [Night];
    const [by, then] = [gain(night, other), often(kinds, other)];
    if (by >= ACT && (was === 0 || then < was)) good.push({ ...one, by, then });
    else if (one.x.id === all[0]!.id && !one.way && then < was) spared = then;
  }
  let once: Answer | undefined;
  const [eve, seconds] = [tonight(game, session), nightAhead(session)];
  for (const { x, way, by, then } of good.sort((a, b) => b.by - a.by).slice(0, HELPED)) {
    const both: [Eve, Eve] = [{ life: eve, habits: life.habits }, { life: eve, habits: way ? withDraft(life, way.draft) : life.habits.filter((y) => y !== x) }];
    const [odds, wish] = [yield* oddsBetween(game, seconds, ...both), yield* wishBetween(game, session, ...both)];
    if (isAgainst({ ...odds, wish }) || (was > 0 && !(yield* isLess(game, kinds, seconds, both)))) continue;
    const it: Answer = { worth, wish, word: way ? 'change' : 'rest', ...(way && { way }), of: x, by: odds.by, ...(wish && odds.better < 0 && { costs: -odds.by }), was, then };
    if (wish) return { found: it, numbers: 0, out: 0 };
    if (odds.better > 0) {
      // What is better at a price that somebody minds, or for doing nothing, is no way to help.
      if (odds.by < ACT || (way && isMostlyIdle(seconds, both[1], x.id))) continue;
      // The best of so many is the luckiest as well, so it takes what it takes on the page of habits.
      const sure = yield* isSure(game, session, both[0].habits, both[1].habits);
      if (sure) return { found: { ...it, by: sure.by }, numbers: 0, out: 0 };
      continue;
    }
    once ??= { ...it, once: { by, torn: odds.torn === true } };
  }
  return { ...(once && { found: once }), numbers: tries.filter((x) => x.way).length, out: tries.filter((x) => !x.way).length, ...(spared !== undefined && { spared }) };
}

/** What one of these answers comes to for what is wanted. */
function* forWish(game: Game, session: Session, { id }: Habit, { word, child, way }: Answer): Generator<void, Wished | undefined> {
  const { life } = session;
  const old = life.habits.find((x) => x.id === id);
  if (!session.wish || !old) return undefined;
  const draft = way?.draft ?? (child && { id, name: child.name, when: old.when, ifs: child.ifs, dos: child.dos });
  const [eve, habits] = [tonight(game, session), word === 'rest' ? life.habits.filter((x) => x !== old) : draft ? withDraft(life, draft) : undefined];
  return habits && (yield* wishBetween(game, session, { life: eve, habits: life.habits }, { life: eve, habits }));
}

/** What makes that very trouble smaller, last night and on others, or that nothing does. `others` had a hand in it as well, whoever had most of it first. Without `kinds` it is only about the habit. The page of habits says the same from then on. */
export function* bestFor(game: Game, session: Session, book: Book, h: Habit, kinds: readonly string[], card?: number, others: readonly Habit[] = []): Generator<void, Answer> {
  const it = yield* bestOf(game, session, book, h, kinds, card, others);
  const { word, way, by, wish, costs, turned, of = h, once, own } = it;
  if (own) advises(game, session, h, own);
  else if ((word === 'rest' || word === 'change') && !once) advises(game, session, of, { word, by, ...(way && { way }), ...(wish && { gains: wish }), ...(costs !== undefined && { costs }), ...(turned && { turned }) });
  return it;
}
function* bestOf(game: Game, session: Session, book: Book, h: Habit, kinds: readonly string[], card?: number, others: readonly Habit[] = []): Generator<void, Answer> {
  const { habits } = session.life;
  const was = often(kinds, book.was!);
  // Whatever is found is what the page of habits says of it as well.
  looksInto(game, session, h);
  const worth = yield* judgeOne(game, session, habits, h);
  const all: Answer[] = [];
  const child = rivalOf(session, h);
  const other = function* (ifs: Habit['ifs'], dos: Habit['dos']) { const way = { h, ifs, dos }; yield* goAnotherWay(game, session, book, way); return book.ways.get(keyOf(way))!; };
  if (child) {
    const { night, worth: { odds } } = yield* other(child.ifs, child.dos);
    if (odds!.better > 0 && odds!.by >= ACT && (yield* isAdvised(game, session, habits, withDraft(session.life, { id: h.id, name: h.name, when: h.when, ifs: child.ifs, dos: child.dos }), odds!.by)) && night.calls.some((c) => c.h === h.id && c.did.length > 0)) all.push({ worth, word: 'child', child, by: odds!.by, was, then: often(kinds, night) });
  }
  const asIs = yield* wordFor(game, session, habits, h, worth);
  const { word, way, gains, turned, costs } = asIs;
  // The way of its child is the child's to take, and may have been named by now.
  if (word === 'change' && way!.child) {
    const { night, worth: { odds } } = yield* other(way!.draft.ifs, way!.draft.dos);
    if (all.length === 0 && child) all.push({ worth, word: 'child', child, by: odds!.by, was, then: often(kinds, night) });
  } else if (word === 'change') {
    const { night, worth: { odds } } = yield* other(way!.draft.ifs, way!.draft.dos);
    all.push({ worth, word, way, turned, wish: gains, by: odds!.by, ...(gains && { costs: costs ?? 0 }), was, then: often(kinds, night) });
  } else if (word === 'rest') {
    const [night] = yield* nightsOf(game, session.left!, book.was!.to, [book.habits.filter((x) => x.id !== h.id)], book.was);
    all.push({ worth, word, wish: gains, by: -worth.odds.by, ...(gains && { costs: costs ?? 0 }), was, then: often(kinds, night!) });
  }
  // What was in its way may have named the very thing.
  const would = card === undefined ? undefined : book.why.would(h.id, card)?.would;
  if (would) {
    const draft = { id: h.id, name: h.name, when: h.when, ifs: h.ifs, dos: h.dos.map((d, i) => (i === card! - h.ifs.length - 1 ? { ...d, args: { ...d.args, [would.slot]: would.value } } : d)) };
    const { night, worth: { odds } } = yield* other(draft.ifs, draft.dos);
    if (odds!.better > 0 && odds!.by >= ACT && (yield* isAdvised(game, session, habits, withDraft(session.life, draft), odds!.by))) all.push({ worth, word: 'change', way: { at: card!, draft }, by: odds!.by, was, then: often(kinds, night) });
  }
  // Nor is the way in which they had it until last evening far to seek.
  const had = session.tried?.[h.id]?.was;
  const draft = { id: h.id, name: h.name, when: h.when, ifs: had?.ifs ?? [], dos: had?.dos ?? [] };
  const at = had?.on && waitsLike(had, h) ? changedAt(h, draft) : undefined;
  if (at !== undefined && JSON.stringify([draft.ifs, draft.dos]) !== JSON.stringify([h.ifs, h.dos])) {
    const { night, worth: { odds } } = yield* other(draft.ifs, draft.dos);
    const then = yield* onLastEve(game, session, habits, withDraft(session.life, draft));
    if (odds!.better > 0 && isWorth(odds!.by, then) && (yield* lasts(game, session, habits, withDraft(session.life, draft)))) all.push({ worth, word: 'change', way: { at, draft }, ...(then !== undefined && { turned: { then, now: odds!.by } }), by: odds!.by, was, then: often(kinds, night) });
  }
  const those: Answer[] = [];
  for (const x of all) {
    const draft = x.way?.draft ?? (x.child && { id: h.id, name: x.child.name, when: h.when, ifs: x.child.ifs, dos: x.child.dos });
    const eve = tonight(game, session);
    if (was > 0 && (x.then >= was || !(yield* isLess(game, kinds, nightAhead(session), [{ life: eve, habits }, { life: eve, habits: draft ? withDraft(session.life, draft) : habits.filter((y) => y.id !== h.id) }])))) continue;
    const wish = x.wish ?? (yield* forWish(game, session, h, x));
    if (!wish || wish.way > 0) those.push({ ...x, wish });
  }
  const [best] = those.sort((a, b) => Number(!!b.wish) - Number(!!a.wish) || b.by - a.by);
  if (best) return best;
  const { found, spared, ...tried } = yield* atHand(game, session, book, byTurn(h, others), kinds, worth);
  return found ?? { worth, word: 'leave', by: 0, was, then: was, ...(would && { named: would.say }), ...(spared !== undefined && { spared }), ...((asIs.word === 'rest' || asIs.word === 'change') && { own: asIs }), tried: { ways: othersLike(game, session.life, { id: h.id, name: h.name, when: h.when, ifs: h.ifs, dos: h.dos }).length, ...tried } };
}

/** What it comes to all in all to lay to rest whoever is behind a trouble, where that is no advice, and most nights are none the worse for it. */
export const sayAllTheSame = ({ odds }: Pick<Worth, 'odds'>): string => `Without it there is less of that, ${odds.better === 0 ? 'and all in all most nights come to much the same.' : `and all in all most nights are better, by about ${points(odds.by)}.`}`;
/** Whether a habit behind a trouble is to be kept for the good that it does. */
export const isKept = ({ odds, wish }: Pick<Worth, 'odds' | 'wish'>): boolean => odds.better > 0 || (!!wish && wish.way > 0);
/** Then the trouble is the price of that, and is called so: nobody is offered to lay to rest what they have just been told to keep. The fullest first. */
export function sayPriceOf(game: Game, life: Life, h: Habit, { odds, wish }: Pick<Worth, 'odds' | 'wish'>): string[] {
  const nights = odds.better === 0 ? '' : `most nights are ${odds.better > 0 ? 'better' : 'worse'} for it, by about ${points(odds.by)}`;
  const wanted = wish && wish.way > 0 ? ` ${sayWished(game, life, wish)}` : '';
  return [`“${nameIn(game, life, h)}”`, 'it'].flatMap((name) => {
    const costs = `That is what ${name} costs`;
    return odds.better > 0 ? [...(wanted ? [`${costs}, and ${nights}.${wanted}`] : []), `${costs}, and ${nights}.`] : [`${costs}.${wanted}${nights && ` All in all ${nights}.`}`];
  });
}
/**
 * What there is to press where nothing helps against a trouble, for a habit behind it that is awake: another word on it where the page of habits has one, for one that is to be kept something about the trouble itself (`write`) where that has been found and else its cards, and a rest only where no night is
 * the worse for it.
 */
export const pressFor = ({ own, worth }: Pick<Answer, 'own' | 'worth'>, isFound: boolean): 'change' | 'write' | 'look' | 'rest' => (own?.word === 'change' && own.way ? 'change' : own || !isKept(worth) ? 'rest' : isFound ? 'write' : 'look');
const some = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
/** The same in a few words, the number first. `vain` says that it never did anything that night, and `brief` leaves out what whoever only wants to know what to do can do without. */
export function sayAnswer(game: Game, life: Life, h: Habit, { worth, word, child, way, turned, of = h, by, wish, costs = 0, was, then, named, once, tried, own, spared: leaving }: Answer, vain = false, brief = false): string {
  if (word === 'leave') {
    // Nobody is told here to leave as it is what the page of habits tells them to lay to rest.
    if (own) {
      const [name, rests] = [`“${nameIn(game, life, h)}”`, own.word === 'rest'];
      const how = rests ? `without ${name}` : `with something else on ${name}`;
      return `Nothing that the page tried is sure to help against this. All the same ${own.gains ? `on most nights ${sayMuch(game, own.gains)} ${how}` : `most nights are better ${how}, by about ${points(own.by ?? 0)}`}: ${rests ? 'let it rest' : 'the page of habits says with what'}.`;
    }
    if (named) return `Leave it as it is. “${capital(named)}” would have done something, and most nights are no better for it.`;
    const good = worth.odds.better > 0 && !(vain && worth.idle);
    // Where leaving it is best that is what it says, first of all: that it is the price of something was read as a riddle.
    const keep = vain && worth.idle ? 'It can rest, or be rewritten.' : good ? `Keep it as it is: most nights are better with ${brief ? 'it' : `“${nameIn(game, life, h)}”`}, by about ${points(worth.odds.by)}.` : sayAlso(game, life, h, { ...worth, word: 'leave' }, -1) || 'Leave it as it is.';
    if (brief) return `${keep} Nothing that the page tried is sure to help.`;
    const all = tried && [tried.ways > 0 && some(tried.ways, 'other way to write it', 'other ways to write it'), tried.numbers > 0 && some(tried.numbers, 'other number', 'other numbers'), tried.out > 0 && (tried.out === 1 ? 'leaving it out' : `leaving out each of ${tried.out} habits`)].filter((x) => x !== false);
    const would = leaving === undefined ? '' : ` Without ${tried!.out > 1 ? `“${nameIn(game, life, h)}”` : 'it'} there would have been ${leaving === 0 ? 'none of this' : `this only ${times(leaving)}`}, and the night as a whole no better.`;
    return `${keep} ${all?.length ? `Nothing that the page tried is sure to help: ${listed(all)}.${would}` : 'Nothing that came to mind helps against this.'}`;
  }
  const to = way && sayCard(game, life, way.draft.ifs.length < of.ifs.length ? of : way.draft, way.at < 0 ? way.draft.ifs.length : way.at);
  const on = of.id === h.id ? '' : `, on “${nameIn(game, life, of)}”`;
  const what = word === 'child' ? `its child, “${titleOf(game.pastimes, { ...child!, when: h.when }, life)}”.` : !way ? '' : way.at < 0 ? `add “${to}”${on}.` : way.draft.ifs.length < of.ifs.length ? `throw away “${to}”${on}.` : `“${to}” instead${on}.`;
  const twin = way && word === 'change' ? twinOf(life, way.draft) : undefined;
  // What has been named already as it is, and what was had before, is known by that.
  const known = `${twin ? ` “${nameIn(game, life, twin)}” is just that, and rests.` : ''}${!turned ? '' : brief ? ' So it was until last evening.' : ` ${sayTurnedBack(turned)}`}`;
  const without = of.id === h.id ? 'without it' : `without “${nameIn(game, life, of)}”`;
  // A second habit has its name there, and that is more than there is room for beside it.
  const spared = brief || of.id !== h.id || was === 0 || vain || then === was ? '' : `, ${then < was ? 'and' : 'but'} last night ${then === 0 ? 'none of this' : `this ${times(then)}, not ${was}`}`;
  // Whoever wants one thing most is told what it costs before they press it.
  const price = costs < ACT ? '' : `, but all in all worse by ${points(costs)}`;
  if (wish) return word === 'rest' ? `On most nights ${sayMuch(game, wish)}, ${without}${spared}${price}.` : `On most nights ${sayMuch(game, wish)}${spared}${price}: ${what}${known}`;
  if (once) return `Last night goes better by ${points(once.by)} ${way ? `with ${what.replace(' instead', '')}` : `${without}.`} ${once.torn ? 'Of other nights some do, and some go worse' : 'Most other nights come to the same'}, so that is no reason to change it.`;
  return word === 'rest' ? `Better by about ${points(by)} most nights ${without}${spared}.` : `Better by about ${points(by)} most nights${spared}: ${what}${known}`;
}

/** Of a habit whose rest something comes of: whether there is less of that with it awake on nights to come, and none of them worse for it. By how much they are better, of 1000. */
export function* ifWoken(game: Game, session: Session, { id }: Pick<Habit, 'id'>, kinds: readonly string[]): Generator<void, number | undefined> {
  const [eve, seconds, { habits }] = [tonight(game, session), nightAhead(session), session.life];
  const both: [Eve, Eve] = [{ life: eve, habits }, { life: eve, habits: habits.map((x) => (x.id === id ? { ...x, on: true } : x)) }];
  const [odds, wish] = [yield* oddsBetween(game, seconds, ...both), yield* wishBetween(game, session, ...both)];
  return odds.better < 0 || isAgainst({ ...odds, wish }) || !(yield* isLess(game, kinds, seconds, both)) ? undefined : odds.by;
}
/** Something to write or to wake that has been tried on other nights, and how much better those are for it. */
export interface Tried {
  draft: HabitDraft;
  /** What has helped is a deed of another place. That there is one is said, and where, but not which: finding it is the player's, and `draft` is what they begin with. */
  there?: HabitDraft;
  /** As in `Helps`. */
  had?: string | undefined;
  wakes?: true;
  by: number;
  wish?: Wished | undefined;
}
/** Something that helps, of all that the page has found out, wherever else it says so: what is to be done about any habit, or something new. */
export type Most = { x: Habit; v: Verdict } | Tried;
const muchOf = ({ by = 0, wish }: { by?: number | undefined; wish?: Wished | undefined }): number => weightOf({ odds: { better: 1, by, changes: [] }, wish });
/** All of that, whatever helps most first. */
export function mostsOf(habits: readonly Habit[], verdict: (x: Habit) => Verdict | undefined, tried: readonly Tried[]): Most[] {
  const known = habits.flatMap((x) => { const v = verdict(x); return v?.word === 'rest' || v?.word === 'change' ? [{ it: { x, v }, much: muchOf({ by: v.by, wish: v.gains }) }] : []; });
  return [...known, ...tried.map((it) => ({ it, much: muchOf(it) }))].filter((y) => y.much >= ACT).sort((a, b) => b.much - a.much).map((y) => y.it);
}
/** So many of them are held against last night: each takes that night once more, and whoever tries it like that needs it as well. */
const HELD = 2;
/** What last night has to say of one of them: by how much it goes better for it, of 1000, and whether it does nothing then. */
export interface LastNight { by: number; idle: boolean }
/**
 * The first of these that last night speaks for as well, or not against: whoever is told of one tries it on that night first of all. Where it speaks against the first few it is the first of all, and that is said with it. Nothing is known (`last`) of one that has been written
 * since that night.
 */
export function* borneOut(game: Game, { left, life }: Pick<Session, 'left' | 'life'>, { was }: Pick<Book, 'was'>, all: readonly Most[]): Generator<void, { most: Most; last?: LastNight } | undefined> {
  const asked: { most: Most; last?: LastNight }[] = [];
  for (const most of all.slice(0, HELD)) {
    const id = 'x' in most ? most.x.id : most.wakes ? most.draft.id : undefined;
    const old = left!.habits.find((y) => y.id === id);
    const now = life.habits.find((y) => y.id === id);
    if (id !== undefined && (!old || !now || now.made >= was!.to)) return asked[0] ?? { most };
    const habits = 'x' in most ? (most.v.word === 'rest' ? left!.habits.filter((y) => y !== old) : withDraft(left!, most.v.way!.draft)) : most.wakes ? left!.habits.map((y) => (y === old ? { ...y, on: true } : y)) : withDraft(left!, most.there ?? most.draft);
    const [night] = (yield* nightsOf(game, left!, was!.to, [habits], was)) as [Night];
    const does = 'x' in most && most.v.word === 'rest' ? undefined : id ?? left!.nextHabit;
    const last = { by: gain(was!, night), idle: does !== undefined && !night.calls.some((c) => c.h === does && c.did.length > 0) };
    // What is done for a wish is not told by how well a night goes.
    if (!last.idle && ('x' in most ? most.v.gains : most.wish)) return { most };
    if (last.by > -MOVED && !last.idle) return { most, last };
    asked.push({ most, last });
  }
  return asked[0];
}
/** The same in a sentence that goes on after what most nights say. */
export const sayLastNight = ({ by, idle }: LastNight): string => (idle ? 'Last night it would have done nothing.' : by <= -MOVED ? `Last night would have been worse for it, by ${points(by)}.` : by >= MOVED ? 'So it is of last night.' : 'Last night would have come to the same.');
/** What there is to do about the habit that something went wrong with, for whoever has not read of either yet: each by its name, and then, where there is room, that it is about what went most wrong. */
export function sayAtTop(game: Game, life: Life, h: Habit, { word, way, of = h, by, wish, costs, turned, was, worth }: Answer): string[] {
  const v: Verdict = { ...worth, ...(word === 'child' ? { word: 'change', way: { at: 0, draft: { ...h }, child: true } } : { word, way }), by, gains: wish, ...(costs !== undefined && { costs }), ...(turned && { turned }) };
  const said = sayMost(game, life, { x: of, v });
  return [...(was > 0 ? [`${said} There is less of what went most wrong for it.`] : []), said, ...sayBriefly(game, life, { x: of, v })];
}
/** The same of another word on a habit where two long names have no room: the button leads to the cards, and there that word stands. */
export const sayBriefly = (game: Game, life: Life, most: Most): string[] => !('x' in most) || most.v.word !== 'change' || most.v.way?.child ? []
  : [`${most.v.gains ? `On most nights ${sayMuch(game, most.v.gains)}` : `Better by about ${points(most.v.by ?? 0)} most nights`}, with another word on “${nameIn(game, life, most.x)}”.`];
export function sayMost(game: Game, life: Life, most: Most): string {
  if ('x' in most) {
    const { x, v } = most;
    if (v.way?.child) return `${v.gains ? `On most nights ${sayMuch(game, v.gains)}` : `Better by about ${points(v.by!)} most nights`}: let the child of “${nameIn(game, life, x)}” have its way.`;
    return sayAnswer(game, life, { ...x, id: 0 }, { worth: v, word: v.word!, way: v.way, turned: v.turned, of: x, by: v.by ?? 0, wish: v.gains, ...(v.gains && { costs: v.costs ?? 0 }), was: 0, then: 0 }) + (v.turnedOver ? ` ${v.turnedOver}` : '');
  }
  const { draft, there, by, wish, had = '' } = most;
  const wakes = most.wakes ?? life.habits.some((x) => x.id === draft.id && !x.on);
  const name = `“${wakes ? nameIn(game, life, { id: draft.id!, name: draft.name }) : nameOf(game.pastimes, draft, life)}”`;
  // One of the same name waits for something else.
  const when = !wakes && life.habits.some((x) => `“${nameIn(game, life, x)}”` === name) ? `, ${sayWhen(game, draft.when, life).replace(/^W/, 'w')}` : '';
  const what = there ? `something that can be done in the ${game.pastimes.get(placeOf(there))!.name}` : wakes ? `${name} awake` : `a new habit, ${name}${when}`;
  const old = wakes && life.habits.find((x) => x.id === draft.id);
  return [`${wish ? `On most nights ${sayMuch(game, wish)}` : `Better by about ${points(by)} most nights`}, with ${what}.`, had, old && sayGivers(game, life, giversIn(game, life, [old]))].filter(Boolean).join(' ');
}
