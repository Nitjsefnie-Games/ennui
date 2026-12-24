import { onAverage } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import { OTHERS, type Odds } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { points } from './again.ts';
import { asTold, eveOf, liveOthers, nightAhead, nightsSoFar, oddsBetween, tonight, type Eve } from './odds.ts';
import type { Session } from './session.ts';
import { saidThen } from './verdict.ts';
import type { Told } from './wish.ts';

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
