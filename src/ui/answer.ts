import type { Game } from '../core/game.ts';
import { titleOf } from '../core/habits.ts';
import { gain, withDraft, type Night } from '../core/again.ts';
import { ACT } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { variants } from '../core/vary.ts';
import { nightsOf, points } from './again.ts';
import { rivalOf, type Rival } from './family.ts';
import { sayCard } from './habits.ts';
import { isMostlyIdle, mindedOf, nightAhead, oddsBetween, othersLike, tonight, type Eve, type OtherWay } from './odds.ts';
import type { Session } from './session.ts';
import { judgeOne, looksInto, wordFor, type Word, type Worth } from './verdict.ts';
import { capital, listed, nameIn } from './words.ts';
import { isAgainst, sayMuch, wishBetween, type Wished } from './wish.ts';
import { goAnotherWay, keyOf, times, type Book } from './worth.ts';

/** The best there is to do about a habit that something went wrong with: what its child would do, or what is said of it anywhere else. */
export interface Answer {
  worth: Worth;
  /** `child`: whoever lay awake beside it does better. `leave`: nothing that came to mind does. */
  word: Word | 'child';
  child?: Rival;
  way?: OtherWay | undefined;
  /** The habit that it is to be done about, where that is another one that had a hand in it. */
  of?: Habit;
  /** How much better most nights are for it, of 1000. */
  by: number;
  /** What comes of it for what is wanted most: where it does anything for that, it is done for that. */
  wish?: Wished | undefined;
  /** How often the thing happened that night, and how often it would have like that. */
  was: number;
  then: number;
  /** What would have done it, of one that did nothing all night, where most nights are no better for that. */
  named?: string;
  /** Only that night is better for it, by so much: other nights go either way, or come to the same (`torn`). */
  once?: { by: number; torn: boolean };
  /** What was tried, where nothing helped: other ways to write it, other numbers on it and on others, and how many habits were left out. */
  tried?: { ways: number; numbers: number; out: number };
  /** How often it would have happened that night without the habit, where that is less often and the night was no better for it. */
  spared?: number;
}
const often = (kinds: readonly string[], { counts }: Pick<NonNullable<Book['was']>, 'counts'>): number => kinds.reduce((n, x) => n + (counts[x] ?? 0), 0);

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
    if (by >= ACT && then <= was) good.push({ ...one, by, then });
    else if (one.x.id === all[0]!.id && !one.way && then < was) spared = then;
  }
  let once: Answer | undefined;
  const [eve, seconds] = [tonight(game, session), nightAhead(session)];
  for (const { x, way, by, then } of good.sort((a, b) => b.by - a.by).slice(0, HELPED)) {
    const both: [Eve, Eve] = [{ life: eve, habits: life.habits }, { life: eve, habits: way ? withDraft(life, way.draft) : life.habits.filter((y) => y !== x) }];
    const [odds, wish] = [yield* oddsBetween(game, seconds, ...both), yield* wishBetween(game, session, ...both)];
    if (isAgainst({ ...odds, wish })) continue;
    const it: Answer = { worth, wish, word: way ? 'change' : 'rest', ...(way && { way }), of: x, by: odds.by, was, then };
    if (wish) return { found: it, numbers: 0, out: 0 };
    if (odds.better > 0) {
      // What is better at a price that somebody minds, or for doing nothing, is no way to help.
      if (odds.by < ACT || (way && isMostlyIdle(seconds, both[1], x.id)) || mindedOf(game, life, seconds, ...both).some((y) => !y.good)) continue;
      return { found: it, numbers: 0, out: 0 };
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

/** `others` had a hand in it as well, whoever had most of it first. */
export function* bestFor(game: Game, session: Session, book: Book, h: Habit, kinds: readonly string[], card?: number, others: readonly Habit[] = []): Generator<void, Answer> {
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
    if (odds!.better > 0 && odds!.by >= ACT && night.calls.some((c) => c.h === h.id && c.did.length > 0)) all.push({ worth, word: 'child', child, by: odds!.by, was, then: often(kinds, night) });
  }
  const { word, way, gains } = yield* wordFor(game, session, habits, h, worth);
  // The way of its child is the child's to take, and may have been named by now.
  if (word === 'change' && way!.child) {
    const { night, worth: { odds } } = yield* other(way!.draft.ifs, way!.draft.dos);
    if (all.length === 0 && child) all.push({ worth, word: 'child', child, by: odds!.by, was, then: often(kinds, night) });
  } else if (word === 'change') {
    const { night, worth: { odds } } = yield* other(way!.draft.ifs, way!.draft.dos);
    all.push({ worth, word, way, wish: gains, by: odds!.by, was, then: often(kinds, night) });
  } else if (word === 'rest') {
    const [night] = yield* nightsOf(game, session.left!, book.was!.to, [book.habits.filter((x) => x.id !== h.id)], book.was);
    all.push({ worth, word, wish: gains, by: -worth.odds.by, was, then: often(kinds, night!) });
  }
  // What was in its way may have named the very thing.
  const would = card === undefined ? undefined : book.why.would(h.id, card)?.would;
  if (would) {
    const draft = { id: h.id, name: h.name, when: h.when, ifs: h.ifs, dos: h.dos.map((d, i) => (i === card! - h.ifs.length - 1 ? { ...d, args: { ...d.args, [would.slot]: would.value } } : d)) };
    const { night, worth: { odds } } = yield* other(draft.ifs, draft.dos);
    if (odds!.better > 0 && odds!.by >= ACT) all.push({ worth, word: 'change', way: { at: card!, draft }, by: odds!.by, was, then: often(kinds, night) });
  }
  // What would have spared them the thing itself comes before what is only better.
  const those: Answer[] = [];
  for (const x of all) { const wish = x.wish ?? (yield* forWish(game, session, h, x)); if (!wish || wish.way > 0) those.push({ ...x, wish }); }
  const [best] = those.sort((a, b) => Number(!!b.wish) - Number(!!a.wish) || Number(b.then < was) - Number(a.then < was) || b.by - a.by);
  if (best) return best;
  const { found, spared, ...tried } = yield* atHand(game, session, book, byTurn(h, others), kinds, worth);
  return found ?? { worth, word: 'leave', by: 0, was, then: was, ...(would && { named: would.say }), ...(spared !== undefined && { spared }), tried: { ways: othersLike(game, session.life, { id: h.id, name: h.name, when: h.when, ifs: h.ifs, dos: h.dos }).length, ...tried } };
}

const some = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
/** The same in a few words, the number first: no phone cuts that off. `vain` says that it never did anything that night. */
export function sayAnswer(game: Game, life: Life, h: Habit, { worth, word, child, way, of = h, by, wish, was, then, named, once, tried, spared: leaving }: Answer, vain = false): string {
  if (word === 'leave') {
    if (named) return `“${capital(named)}” would have done something, and most nights are no better for it.`;
    const all = tried && [tried.ways > 0 && some(tried.ways, 'other way to write it', 'other ways to write it'), tried.numbers > 0 && some(tried.numbers, 'other number', 'other numbers'), tried.out > 0 && (tried.out === 1 ? 'leaving it out' : `leaving out each of ${tried.out} habits`)].filter((x) => x !== false);
    return `${all?.length ? `Nothing helped of what the page tried: ${listed(all)}.${leaving === undefined ? '' : ` Without ${tried!.out > 1 ? `“${nameIn(game, life, h)}”` : 'it'} there would have been ${leaving === 0 ? 'none of this' : `this only ${times(leaving)}`}, and the night as a whole no better.`}` : 'Nothing that came to mind would have helped.'} ${vain && worth.idle ? 'It can rest, or be rewritten.' : worth.odds.better > 0 ? `Most nights it does good all the same, by about ${points(worth.odds.by)}.` : ''}`.trim();
  }
  const to = way && sayCard(game, life, way.draft.ifs.length < of.ifs.length ? of : way.draft, way.at < 0 ? way.draft.ifs.length : way.at);
  const on = of.id === h.id ? '' : `, on “${nameIn(game, life, of)}”`;
  const what = word === 'child' ? `its child, “${titleOf(game.pastimes, { ...child!, when: h.when }, life)}”.` : !way ? '' : way.at < 0 ? `add “${to}”.` : way.draft.ifs.length < of.ifs.length ? `throw away “${to}”${on}.` : `“${to}” instead${on}.`;
  const without = of.id === h.id ? 'without it' : `without “${nameIn(game, life, of)}”`;
  // A second habit has its name there, and that is more than there is room for beside it.
  const spared = of.id !== h.id || was === 0 || vain || then === was ? '' : then === 0 ? ', and none of this' : `, ${then < was ? 'and' : 'but'} this ${times(then)}, not ${was}`;
  if (wish) return word === 'rest' ? `On most nights ${sayMuch(game, wish)}, ${without}${spared}.` : `On most nights ${sayMuch(game, wish)}${spared}: ${what}`;
  if (once) return `Last night goes better by ${points(once.by)} ${way ? `with ${what.replace(' instead', '')}` : `${without}.`} ${once.torn ? 'Other nights go either way.' : 'Most other nights come to the same.'}`;
  return word === 'rest' ? `Better by about ${points(by)} most nights ${without}${spared}.` : `Better by about ${points(by)} most nights${spared}: ${what}`;
}
