import type { Ctx, TaleData, TaleSpec } from '../../core/types.ts';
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
/** Seconds without anybody there after which nobody shows or says anything new: they keep it until there is somebody to show. */
export const ALONE = 30;
/** What is worth so much is said at once. */
const GRAVE = 12;

/** All that can be told, with whether any of it is only so on some occasions. */
const TALES = new Map<string, { all: readonly Telling[]; many: boolean; some: boolean }>();
/** Takes note of all the tales there are. One from an older save says nothing of what else was so then, and is told in words that are always true. */
export function told(tales: Readonly<Record<string, TaleSpec<Hamlet>>>): Record<string, TaleSpec<Hamlet>> {
  for (const [kind, { say, many }] of Object.entries(tales)) TALES.set(kind, { all: say, many: !!many, some: (say as readonly Telling[]).some((x) => x.fits) });
  return Object.fromEntries(Object.entries(tales).map(([kind, tale]) => {
    const all = tale.say as readonly Telling[];
    const plain = all.filter((x) => !x.fits);
    if (plain.length === all.length) return [kind, tale];
    return [kind, { ...tale, say: all.map((x, i) => (x.fits ? Object.assign((d: TaleData) => (d.nth === undefined ? plain[i % plain.length]! : x)(d), { fits: x.fits, ...(x.once && { once: true as const }) }) : x)) }];
  }));
}

/** What only goes along with an answer, or is to be seen on the page as well: it is left out rather than said again. */
const ASIDE = ['told-own', 'told-love', 'told-hate', 'bucket-put', 'bucket-later'];
/** Tells it in words that have not been heard for a while, or has it only counted. Gives back what is needed to read it again. */
export function tell(s: Hamlet, ctx: Ctx, kind: string, w: number, d: TaleData = {}, about?: string): { d: TaleData; way?: number } {
  const { all, many, some } = TALES.get(kind)!;
  // It has one way of being told, and is no everyday thing.
  if (all.length < 2 && !many) {
    ctx.tell(kind, w, d, about);
    return { d };
  }
  const here = ctx.now - ctx.here <= ALONE;
  /** How many there have been, the day of the last, and for each telling when it was last heard. */
  const heard = (s.told[kind] ??= [0, -99]);
  while (heard.length < all.length + 2) heard.push(-1);
  const before = { nth: heard[0]! + 1, since: s.day - heard[1]! };
  heard[0] = before.nth;
  heard[1] = s.day;
  const now = s.company;
  let best = -1;
  let rank = Infinity;
  let oldest = 0;
  let age = Infinity;
  let last = -1;
  // Of a night one of each kind is read, so all of a kind are told in the same words.
  const same = here ? -1 : heard.indexOf(now, 2) - 2;
  if (same >= 0 && (!all[same]!.fits || all[same]!.fits(d, before))) best = same;
  else for (let n = 0; n < all.length; n++) {
    // Whoever has been here before does not hear it in the same order.
    const i = (n + ctx.again * 5) % all.length;
    const x = all[i]!;
    const at = heard[i + 2]!;
    if (at > last) last = at;
    if ((x.once && at >= 0) || (x.fits && !x.fits(d, before))) continue;
    if (at < age) [oldest, age] = [i, at];
    if (at >= 0 && now - at < HOUR) continue;
    const order = (!!x.fits === here ? 0 : HOUR * 1e6) + at;
    if (order < rank) [best, rank] = [i, order];
  }
  // Whatever a hand has done has an answer.
  const answer = ctx.habit === 0 && s.hand === ctx.now;
  const quiet = best < 0 ? !answer || ASIDE.includes(kind) : !answer && here && w < GRAVE && last >= 0 && now - last < gap(all.length);
  const way = best < 0 ? oldest : best;
  if (!quiet) heard[way + 2] = now;
  // Whoever tells it has just put that together, and it is nobody else's.
  if (some) (d as Record<string, string | number>).nth = before.nth;
  ctx.tell(kind, w, d, about, { way, ...(quiet && { quiet: true as const }) });
  return { d, way };
}
