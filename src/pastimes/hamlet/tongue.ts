import type { Ctx, How, TaleData, TaleSpec } from '../../core/types.ts';
import type { Hamlet } from './rules.ts';

/**
 * What the village has said, and in which words. Nobody hears a sentence twice within an hour of being there, nor in the morning what was said in the evening:
 * what is true of this moment alone comes before what is always true, and what was heard longest ago before the rest. Once all of it has been heard, it is only counted.
 */
type Say = (d: TaleData) => string;
/** Of its like: how many there have been, this one among them, and how many days ago the last one was. */
interface Before { nth: number; since: number }
export interface Telling extends Say {
  /** Whether it is so. Without it, it always is. */
  fits?(d: TaleData, before: Before): boolean;
  /** A joke for one time in a life. */
  once?: true;
}
export const when = (fits: NonNullable<Telling['fits']>, say: Say): Telling => Object.assign((d: TaleData) => say(d), { fits });
export const is = (key: string, value: string, say: Say): Telling => when((d) => d[key] === value, say);
export const has = (key: string, say: Say): Telling => when((d) => !!d[key], say);
/** From the so-manieth time on. */
export const from = (n: number, say: Say): Telling => when((_, { nth }) => nth >= n, say);
/** Of two people one is like that. That one comes first. */
export const either = (temper: string, say: (x: string, y: string, d: TaleData) => string): Telling =>
  when(({ ta, tb }) => ta === temper || tb === temper, (d) => (d.ta === temper ? say(String(d.a), String(d.b), d) : say(String(d.b), String(d.a), d)));
export const once = (telling: Telling): Telling => Object.assign((d: TaleData) => telling(d), { fits: telling.fits ?? (() => true), once: true as const });

/** Seconds of somebody being there before anything is said in the same words again: an hour, and as long as it may wait before it is said. */
const HOUR = 3900;
/** And between two things of a kind: longer where there are few ways to say it, so that they are not all heard in a row. */
const gap = (ways: number) => Math.max(100, Math.min(600, HOUR / 2 / ways));
/** What is worth so much is said at once. */
const GRAVE = 12;

/** A tale from an older save says nothing of what else was so then, and is told as one that always is. */
export function told<S>(tales: Readonly<Record<string, TaleSpec<S>>>): Record<string, TaleSpec<S>> {
  return Object.fromEntries(Object.entries(tales).map(([kind, tale]) => {
    const all = tale.say as readonly Telling[];
    const plain = all.filter((x) => !x.fits);
    if (plain.length === all.length) return [kind, tale];
    return [kind, { ...tale, say: all.map((x, i) => (x.fits ? Object.assign((d: TaleData) => (d.nth === undefined ? plain[i % plain.length]! : x)(d), { fits: x.fits, ...(x.once && { once: true as const }) }) : x)) }];
  }));
}

/** In which words this is told now, and what goes with it so that it can be read again. Nothing for what has one way of being told and is no everyday thing. */
export function wording(s: Hamlet, ctx: Ctx, { say, many }: TaleSpec<Hamlet>, kind: string, w: number, d: TaleData, here: boolean): { d: TaleData; how: How } | undefined {
  const all = say as readonly Telling[];
  if (all.length < 2 && !many) return undefined;
  /** How many there have been, the day of the last, and for each telling when it was last heard. */
  const heard = (s.told[kind] ??= [0, -99]);
  while (heard.length < all.length + 2) heard.push(-1);
  const before = { nth: heard[0]! + 1, since: s.day - heard[1]! };
  [heard[0], heard[1]] = [before.nth, s.day];
  const now = s.company;
  let [best, rank, oldest, age, last] = [-1, Infinity, 0, Infinity, -1];
  for (let n = 0; n < all.length; n++) {
    // Whoever has been here before does not hear it in the same order.
    const i = (n + ctx.again * 5) % all.length;
    const [x, at] = [all[i]!, heard[i + 2]!];
    last = Math.max(last, at);
    if ((x.once && at >= 0) || (x.fits && !x.fits(d, before))) continue;
    // Of a night one of each kind is read, so all of a kind are told in the same words.
    if (!here && at === now) {
      best = i;
      break;
    }
    if (at < age) [oldest, age] = [i, at];
    if (at >= 0 && now - at < HOUR) continue;
    const order = (!!x.fits === here ? 0 : HOUR * 1e6) + at;
    if (order < rank) [best, rank] = [i, order];
  }
  // Whatever a hand has done has an answer.
  const answer = ctx.habit === 0 && s.hand === ctx.now;
  const quiet = !answer && (best < 0 || (here && w < GRAVE && last >= 0 && now - last < gap(all.length)));
  const way = best < 0 ? oldest : best;
  if (!quiet) heard[way + 2] = now;
  return { d: all.some((x) => x.fits) ? { ...d, nth: before.nth } : d, how: { way, ...(quiet && { quiet: true as const }) } };
}
