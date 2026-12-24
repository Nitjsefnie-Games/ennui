import { onAverage } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import { ACT, OTHERS, type Brief, type Odds } from '../core/odds.ts';
import type { Habit, HabitDraft, Life } from '../core/types.ts';
import { points } from './again.ts';
import { asTold, eveOf, lastEve, liveOthers, nightAhead, nightsSoFar, oddsBetween, tonight, type Eve } from './odds.ts';
import { nameSubject, subjectsOf, timesOf } from './purpose.ts';
import type { Session } from './session.ts';
import { isSameCards, saidThen } from './verdict.ts';
import { subjectOf, type Told } from './wish.ts';

/** What has changed since a number was told that is another one now: the evening from which nights begin, or the habits beside it. Both are tried, and nothing is said on a guess. */

/** From so much on, of 1000, two numbers are not the same to whoever has read both. What chance makes of one is less. */
const APART = 50;
/** So much more or less of something, of 1000, somebody sees who looks at the place. */
const SEEN = 50;

/**
 * What there is more or less of in one of these places as the nights of one evening begin than when those of another did, in its own words: “less of the yard left in the Cipher”. What comes and goes from one minute to the next is nothing that has changed, so
 * all four of the ones have to be on the one side of all four of the others.
 */
export function* whatMoved(game: Game, was: Life, now: Life, places: readonly string[] = Object.keys(now.pastimes)): Generator<void, string> {
  const eves: Life[][] = [[], []];
  for (const [k, life] of [was, now].entries()) for (let i = 1; i <= OTHERS; i++) eves[k]!.push(yield* eveOf(game, life, i));
  let most = { by: 0, say: '' };
  for (const p of places) {
    const { name, fares } = game.pastimes.get(p)!;
    if (!fares || !was.pastimes[p] || !now.pastimes[p]) continue;
    for (const [key, words] of Object.entries(fares.words)) {
      const [a, b] = eves.map((all) => all.map((x) => fares.parts(x.pastimes[p]!.s).find((y) => y.key === key)?.n ?? 0)) as [number[], number[]];
      const by = onAverage(b) - onAverage(a);
      const apart = by > 0 ? Math.min(...b) > Math.max(...a) : Math.max(...b) < Math.min(...a);
      if (apart && Math.abs(by) >= SEEN && Math.abs(by) > Math.abs(most.by)) most = { by, say: `${words[by > 0 ? 0 : 1]} in the ${name}` };
    }
  }
  return most.say;
}
/** That it is the evening, and what of it. */
export const sayEvening = (moved: string): string => `the evening has moved on since, ${moved ? `with ${moved}` : 'and these are other nights'}`;

/** So much more or less often something has to happen in a night, by itself and as a share of the larger number, to be what has changed: more than nights are apart by chance. */
const [TIMES, SHARE] = [4, 0.25];
/**
 * What nights that begin now are like, held against those of the evening before the last night: a habit does something else because the village is another one, and that can be counted. What is wanted comes first, then what the habit is for (`x`), and then what the places it is about go by. All four
 * of the ones have to be on the one side of all four of the others. Where nights do not say it, it is how the evening begins, as far as anything of that has moved.
 */
function* sinceLast(game: Game, session: Session, eve: Life, x: Pick<Habit, 'when' | 'dos'>): Generator<void, string> {
  const [seconds, life] = [nightAhead(session), tonight(game, session)];
  const both: [Eve, Eve] = [{ life: eve, habits: eve.habits }, { life, habits: session.life.habits }];
  yield* liveOthers(game, seconds, both);
  const [then, now] = both.map((e) => nightsSoFar(seconds, e, e).map(([night]) => night)) as [Brief[], Brief[]];
  /** On average on either, where that is clearly another. */
  const apart = (of: (night: Brief) => number): readonly [number, number] | undefined => {
    const [a, b] = [then, now].map((all) => all.map(of)) as [number[], number[]];
    return Math.min(...b) > Math.max(...a) || Math.max(...b) < Math.min(...a) ? [onAverage(a), onAverage(b)] : undefined;
  };
  for (const of of [...(session.wish ? [subjectOf(session.wish)] : []), ...subjectsOf(game, x)]) {
    if (!of.shows) continue;
    const [a, b] = apart((night) => timesOf(game, of, night)) ?? [0, 0];
    if (Math.abs(b - a) < Math.max(TIMES, SHARE * Math.max(a, b))) continue;
    const [had, has] = [a, b].map((n) => (Math.round(n) === 0 ? 'none' : String(Math.round(n)))) as [string, string];
    return `nights like this one have ${has === 'none' ? 'no' : has} ${nameSubject(game, undefined, of).replace(/^./, (y) => y.toLowerCase())}, and those had ${had}`;
  }
  const places = [...new Set([...x.dos.map((d) => d.p), ...(session.wish ? [session.wish.p] : [])])].filter((p) => p in eve.pastimes && p in life.pastimes);
  const [most] = places.flatMap((p) => Object.entries(game.pastimes.get(p)!.fares?.words ?? {}).flatMap(([key, words]) => {
    const [a, b] = apart((night) => night.parts[p]?.[key]?.[0] ?? 0) ?? [0, 0];
    return Math.abs(b - a) >= SEEN ? [{ by: Math.abs(b - a), say: `${words[b > a ? 0 : 1]} in the ${game.pastimes.get(p)!.name}` }] : [];
  })).sort((a, b) => b.by - a.by);
  return most ? `nights like this one have ${most.say} than those had` : sayEvening(yield* whatMoved(game, eve, life, places));
}
/** Where a habit is to be kept (1) that was to rest on the evening before the last night, or the other way round (-1): that it was, and what has changed since. Both were so, each on its evening, and whoever reads only the second takes the first for wrong. */
export function* sayTurnedOver(game: Game, session: Session, x: Habit, side: 1 | -1): Generator<void, string> {
  const eve = lastEve(session);
  if (!eve || x.made > eve.now || session.foretold?.[x.id]?.side !== -side) return '';
  return `Last evening it was to ${side > 0 ? 'rest' : 'be kept'}: ${yield* sinceLast(game, session, eve, x)}.`;
}
/** Of something that is suggested and that somebody had until the evening before the last night, word for word: that they had it, what they were told as they changed it, and what is otherwise now. */
export function* sayHadIt(game: Game, session: Session, draft: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): Generator<void, string> {
  const eve = lastEve(session);
  const had = eve && Object.values(session.tried ?? {}).find(({ was }) => was?.on && isSameCards(was, draft));
  if (!had) return '';
  const { by = 0, on } = had.said ?? {};
  return `You had it like that until last evening${on === 'most' && by >= ACT ? `, and were told that nights would be better otherwise, by ${points(by)}` : ''}: ${yield* sinceLast(game, session, eve, draft)}.`;
}

const signed = ({ better, by }: Pick<Odds, 'better' | 'by'>): number => (better === 0 ? 0 : by);
/** The place whose nights have gone furthest from what they were for it. */
function placeOfIt(then: readonly [Eve, Eve], now: readonly [Eve, Eve], seconds: number): string | undefined {
  const by = (both: readonly [Eve, Eve]) => {
    const all = new Map<string, number>();
    for (const [a, b] of nightsSoFar(seconds, ...both)) for (const p of Object.keys(b.fared)) all.set(p, (all.get(p) ?? 0) + onAverage(b.fared[p]!) - onAverage(a.fared[p] ?? []));
    return all;
  };
  const [x, y] = [by(then), by(now)];
  return [...y].map(([p, n]) => ({ p, far: Math.abs(n - (x.get(p) ?? 0)) })).sort((a, b) => b.far - a.far)[0]?.p;
}
/**
 * Where a number is clearly another than the one that was told of the same thing earlier this evening: what it was, and what makes the difference. `of` is a habit, or several that rest and would be woken, and `now` what is said of that by now. Where both the evening and the habits
 * beside it are others, this evening is asked once more with the habits that there were then: whichever number that comes to says which of the two it was.
 */
export function* sayOtherwise(game: Game, session: Session, of: Habit | readonly Habit[], now: Pick<Told, 'better' | 'by' | 'torn' | 'wish'>): Generator<void, string> {
  const then = saidThen(session, of);
  // What goes either way has no number.
  if (!then || then.odds.torn || now.torn || now.wish || Math.abs(signed(now) - signed(then.odds)) < APART) return '';
  const { life } = session;
  const [eve, seconds, ids] = [tonight(game, session), nightAhead(session), new Set('id' in of ? [of.id] : of.map((x) => x.id))];
  /** Without it and with it, among these. */
  const both = (at: Life, all: readonly Habit[]): [Eve, Eve] => ('id' in of ? [{ life: at, habits: all.filter((x) => !ids.has(x.id)) }, { life: at, habits: all }]
    : [{ life: at, habits: all }, { life: at, habits: all.map((x) => (ids.has(x.id) ? { ...x, on: true } : x)) }]);
  const others = (all: readonly Habit[]) => livedWith(all.filter((x) => !ids.has(x.id)));
  const n = signed(then.odds);
  const was = `A while ago ${n === 0 ? 'it came to the same' : `that was ${n > 0 ? '+' : '−'}${points(n)}`}`;
  // Of a number from a page that was closed since nobody knows which habits there were then.
  if (!then.beside) return `${was}, and things have changed since.`;
  let isEvening = others(then.beside) === others(life.habits);
  if (!isEvening) {
    const x = signed(asTold(life, yield* oddsBetween(game, seconds, ...both(eve, then.beside))));
    isEvening = Math.abs(x - signed(now)) <= Math.abs(x - signed(then.odds));
  }
  let why = `other habits stand beside ${'id' in of ? 'it' : 'them'} since`;
  if (isEvening) {
    const mine = both(eve, life.habits);
    yield* liveOthers(game, seconds, mine);
    const p = placeOfIt(both(then.eve, then.beside), mine, seconds);
    why = sayEvening(yield* whatMoved(game, then.eve, eve, p === undefined ? [] : [p]));
  }
  return `${was}: ${why}.`;
}
