import { changes, gain, gains, judge, MOVED, onAverage, type Change, type Fare, type Night } from './again.ts';
import { mix } from './rand.ts';
import type { Life } from './types.ts';

/** On so many other nights something is tried, and all of them have to say the same. Of 140 habits twelve did good or harm on each of four nights, and all of those did so over the eight nights after them. Of 22 that did on three of the four it was thirteen, and two did the opposite. */
export const OTHERS = 4;
/** Where those do not agree it is asked of so many, and all but one have to say it. */
export const SURE = 8;
/** Such a share of them has to come to the same for all to do so. */
const NEARLY = 0.75;
/**
 * So many seconds after one another those nights begin. Of an old village waking eleven habits came to anything between 25 worse and 2 better on ten evenings half a minute apart, where chance alone would have made about half of that: how things stand at the second
 * at which somebody leaves goes on for the whole night. With a minute between them one evening is as far from the next as chance has it, and with half a minute it is not. Nights that begin later with nobody there are all of the one evening, and no better.
 */
export const LATER = 60;
/** From so much on, of 1000, something is worth doing something about. */
export const ACT = 20;

/**
 * By how much, of 1000, most nights have to go better or worse for something before that can be counted on. Of a thousand changes in the first evenings of simulated lives, one that was said to
 * come to this much did so in the night to come nine times of ten and the opposite once in fifteen. Of what was said to come to less little more than half did, and nine of ten came to less than this.
 */
export const COUNTS = 50;

/** Those of several nights that go one way for something: how many, by how much on average, of 1000, and in what. */
export interface Side {
  n: number;
  by: number;
  changes: readonly Change[];
}
/** What something comes to on most nights, whatever came of it on one. */
export interface Odds {
  /** Whether most nights go better (1) or worse (-1) for it, and by how much, of 1000. Nothing where most of them come to the same. */
  better: -1 | 0 | 1;
  by: number;
  /** They do not agree, and nobody can say what comes of it: whatever it was on one of them is luck. */
  torn?: true;
  /** The place that makes them disagree most of all, where one does so more than all the others together. */
  unsure?: string;
  /** Where they do not agree: those that are better for it, and those that are worse. Which nights those are is luck: what set eight of them apart did not do so on sixteen others. */
  split?: { better: Side; worse: Side };
  /** How many nights have been asked. */
  nights?: number;
  /** What those nights are better and worse in. */
  changes: readonly Change[];
}

export const counts = ({ better, by, torn }: Pick<Odds, 'better' | 'by' | 'torn'>): boolean => !torn && better !== 0 && Math.abs(by) >= COUNTS;

/** The same life with other chances: the `i`th of them. Never with its own, which are those of the night to come. */
export function withChances(life: Life, i: number): Life {
  const seed = mix(life.seed, i, 0x0dd5);
  return { ...life, seed: seed === life.seed ? seed ^ 1 : seed };
}

/** All that is kept of another night. */
export type Brief = Fare & Pick<Night, 'counts' | 'signals' | 'unanswered' | 'came'> & { calls: Asks };
/** How often a habit was asked in a night, and how often it did something then. Where it did not: which card was in its way, by its place, and which other habit had done the same in that very moment, by its number. */
export interface Asked {
  asked: number;
  did: number;
  held: Readonly<Record<number, number>>;
  first: Readonly<Record<number, number>>;
  took?: Took;
}
/** The ennui that a habit used up in a night: how often, all of it, and the least and the most at one time. */
export interface Took { times: number; n: number; low: number; high: number }
export type Asks = Readonly<Record<number, Asked>>;
/** One and the other together. */
export const addTook = (a: Took | undefined, b: Took): Took => (a ? { times: a.times + b.times, n: a.n + b.n, low: Math.min(a.low, b.low), high: Math.max(a.high, b.high) } : b);
function asksIn({ calls, habits }: Pick<Night, 'calls' | 'habits'>): Asks {
  const all: Record<number, { asked: number; did: number; held: Record<number, number>; first: Record<number, number>; took?: Took }> = {};
  const dos = new Map(habits.map((x) => [x.id, x.dos]));
  let now: Night['calls'] = [];
  for (const call of calls) {
    const { at, h, did, by, card, took: n } = call;
    if (by !== undefined) continue;
    if (now[0]?.at !== at) now = [];
    const mine = (all[h] ??= { asked: 0, did: 0, held: {}, first: {} });
    mine.asked += 1;
    if (n !== undefined) mine.took = addTook(mine.took, { times: 1, n, low: n, high: n });
    if (did.length > 0) { mine.did += 1; now.push(call); continue; }
    mine.held[card] = (mine.held[card] ?? 0) + 1;
    const quicker = now.find((x) => x.did.some((d) => dos.get(h)?.some((y) => y.p === d.p && y.key === d.key)));
    if (quicker) mine.first[quicker.h] = (mine.first[quicker.h] ?? 0) + 1;
  }
  return all;
}
export const inBrief = ({ fared, parts, wrongs, counts, signals, unanswered, came, calls, habits }: Night): Brief => {
  const means = (of: Readonly<Record<string, readonly number[]>>) => Object.fromEntries(Object.entries(of).map(([key, all]) => [key, [all.reduce((sum, v) => sum + v, 0) / Math.max(1, all.length)]]));
  return {
    fared: Object.fromEntries(Object.entries(fared).map(([p, all]) => [p, [onAverage(all)]])),
    parts: Object.fromEntries(Object.entries(parts).map(([p, all]) => [p, means(all)])), wrongs: { length: wrongs.length }, counts, signals, unanswered, came, calls: asksIn({ calls, habits }),
  };
};

/** So many times more or less often something has to happen in all of the nights together, by such a share of how often it does, and so much more than chance alone brings about, to be worth a word: what stood out by less than that on four nights was as often gone on the next eight. */
const MORE = { times: 4, share: 0.25, chance: 2.5 };
/** How many times more than what chance alone would make of nights that are as far apart as these. */
export function plainness(by: readonly number[]): number {
  const more = by.reduce((sum, y) => sum + y, 0) / Math.max(1, by.length);
  return Math.abs(more) / (Math.sqrt(by.reduce((sum, y) => sum + (y - more) ** 2, 0) / (by.length - 1) / by.length) || 1e-9);
}
/** So many times more it has to be before the one thing of a hundred that stands out the most is told: the luckiest of so many goes the same way on four nights by chance as well. */
const PLAIN = 4;
const isPlain = (times: readonly (readonly [was: number, now: number])[]): boolean => [0, 1].some((k) => times.every((x) => x[k] === 0)) || plainness(times.map(([a, b]) => b - a)) >= PLAIN;
/**
 * What happens more often on every one of these nights, or less often on every one, for a change: whichever stands out the most, and how often on average, where that is plain. Of 227 changes
 * told of by three evenings of players 21 of 100 were none on 32 other nights before that was asked, and with it 6 of 100 are, with nearly all of those that are so.
 */
export function moreOf(nights: readonly (readonly [was: Pick<Brief, 'counts'>, now: Pick<Brief, 'counts'>])[], may: (key: string) => boolean, share = MORE.share): { key: string; was: number; now: number } | undefined {
  const keys = new Set(nights.flatMap((x) => x.flatMap(({ counts: all }) => Object.keys(all))));
  const all = [...keys].flatMap((key) => {
    const times = nights.map(([a, b]) => [a.counts[key] ?? 0, b.counts[key] ?? 0] as const);
    const { much, ...x } = standsOut(times, share);
    return much > 0 && isPlain(times) && may(key) ? [{ key, ...x, much }] : [];
  }).sort((a, b) => b.much - a.much);
  return all[0] && { key: all[0].key, was: all[0].was, now: all[0].now };
}
/** How often something happened on average on these nights without a change and with it, and how much that stands out: 0 where it does not. */
export function standsOut(times: readonly (readonly [was: number, now: number])[], share = MORE.share): { was: number; now: number; much: number } {
  const all: [number, number] = [0, 0];
  for (const [a, b] of times) { all[0] += a; all[1] += b; }
  const [by, most] = [all[1] - all[0], Math.max(...all)];
  const [was, now] = all.map((n) => Math.round(n / times.length)) as [number, number];
  const clear = was !== now && Math.abs(by) >= MORE.times && Math.abs(by) >= most * share && Math.abs(by) >= MORE.chance * Math.sqrt(most) && times.every(([a, b]) => (b - a) * by > 0);
  return { was, now, much: clear ? Math.abs(by) / Math.sqrt(most) : 0 };
}

/** Several nights as if they were one: each of them is one look at it. */
function asOne(nights: readonly Fare[]): Fare {
  const all = (of: (x: Fare) => Readonly<Record<string, readonly number[]>> | undefined) =>
    Object.fromEntries([...new Set(nights.flatMap((x) => Object.keys(of(x) ?? {})))].map((key) => [key, nights.map((x) => of(x)?.[key]?.[0] ?? 0)]));
  const fared = all((x) => x.fared);
  return { fared, parts: Object.fromEntries(Object.keys(fared).map((p) => [p, all((x) => x.parts[p])])), wrongs: { length: nights.reduce((sum, x) => sum + x.wrongs.length, 0) } };
}

/** Whether nights go this `way` in something one by one, all but one of eight, and not only all together. */
const isEach = (by: readonly number[], way: number): boolean => by.filter((x) => x * way <= 0).length <= Math.floor(by.length / SURE);
/**
 * By how much they go better or worse all together, and in what, down to changes of `MOVED`. A part of a place is only named where it goes that way on each of them, and else the
 * place, where that does. What was named against a number before that was the largest of a dozen things that chance had moved: of 36 five were so on 32 other nights.
 */
export function inAll(nights: readonly (readonly [was: Fare, now: Fare])[]): { by: number; changes: Change[] } {
  const [was, now] = [0, 1].map((k) => asOne(nights.map((x) => x[k]!))) as [Fare, Fare];
  const { p: most } = judge(was, now);
  const isSo = ({ p, key, by }: Pick<Change, 'p' | 'key' | 'by'>) => isEach(nights.map(([a, b]) => { const [x, y] = [a, b].map((z) => (key === undefined ? z.fared[p] : z.parts[p]?.[key])?.[0] ?? 0) as [number, number]; return y - x; }), Math.sign(by));
  // The morning after most nights is no one morning.
  const all = changes(was, now, most, MOVED).map((x) => ({ ...x, gone: false }));
  const named = all.flatMap(({ key, ...place }): Change[] => (key !== undefined && isSo({ ...place, key }) ? [{ ...place, key }] : place.p !== most && isSo(place) ? [place] : []));
  const whole = gains(was, now).find((x) => x.p === most);
  if (whole && Math.abs(whole.by) >= MOVED && isSo(whole) && !named.some((x) => x.p === most)) named.push({ ...whole, gone: false });
  return { by: gain(was, now), changes: named.sort((x, y) => Math.abs(y.by) - Math.abs(x.by)) };
}

type Pairs = readonly (readonly [was: Fare, now: Fare])[];
const signOf = (by: number): number => (Math.abs(by) < MOVED ? 0 : Math.sign(by));
/** By how much each of them goes better or worse in one place alone. */
const gainsAt = (nights: Pairs, p: string): number[] => nights.map(([was, now]) => gains(was, now).find((x) => x.p === p)?.by ?? 0);
/** Whether they can still come to go this `way`, however those after them go: one of them alone may say something else. `own` is as in `oddsOf`. */
export const mayGo = (nights: Pairs, way: 1 | -1, own?: string): boolean => [nights.map(([was, now]) => gain(was, now)), ...(own === undefined ? [] : [gainsAt(nights, own)])].some((all) => all.filter((by) => signOf(by) !== way).length <= 1);
/** Whether they cannot come to say anything any more. */
export const isHopeless = (nights: Pairs, own?: string): boolean => !mayGo(nights, 1, own) && !mayGo(nights, -1, own);
/** The place whose nights go further apart, from the best to the worst for the change, than those of all others together. */
function whoVaries(nights: Pairs): string | undefined {
  const by = new Map<string, number[]>();
  for (const [was, now] of nights) for (const x of gains(was, now)) by.set(x.p, [...(by.get(x.p) ?? []), x.by]);
  const all = [...by].map(([p, of]) => ({ p, wide: Math.max(...of) - Math.min(...of) })).sort((a, b) => b.wide - a.wide);
  return all[0] && all[0].wide * 2 > all.reduce((sum, x) => sum + x.wide, 0) ? all[0].p : undefined;
}
/** Which way nearly all of them go. */
const wayOf = (all: readonly number[]): 1 | -1 | undefined => ([1, -1] as const).find((way) => all.filter((by) => signOf(by) === way).length >= all.length - Math.floor(all.length / SURE));
/**
 * What those nights say, each as it was and with the change, once there are enough of them. The number is that of all of them, so that what two changes come to one after the other adds up. `own` is the only place in which anything is done otherwise.
 * Where eight of them go either way it is mostly chance, and chance elsewhere: of 31 habits in three saves on which four nights did not agree, 27 came to less than 2 over sixteen nights, and one made each of them better in its own place. So then its own place
 * says which way it goes, if nights go that way on average as well, and what comes to little on average comes to nothing.
 */
export function oddsOf(nights: Pairs, own?: string): Odds | undefined {
  const n = nights.length;
  if (n < OTHERS) return undefined;
  const all = nights.map(([was, now]) => gain(was, now));
  const { by, changes: what } = inAll(nights);
  const same: Odds = { better: 0, by: 0, nights: n, changes: [] };
  const better = wayOf(all);
  // One night that says something else has to weigh little beside the others.
  if (better !== undefined && by * better >= (all.every((x) => signOf(x) === better) ? MOVED : ACT)) return { better, by, nights: n, changes: what };
  if (better === undefined && all.filter((x) => signOf(x) === 0).length >= NEARLY * n) return same;
  if (n >= SURE) {
    const way = own === undefined ? undefined : wayOf(gainsAt(nights, own));
    if (way !== undefined && by * way >= ACT) return { better: way, by, nights: n, changes: what };
    const [most, sum] = [Math.max(...all.map(Math.abs)), all.reduce((x, y) => x + Math.abs(y), 0)];
    if (Math.abs(by) < ACT && most * 2 < sum) return same;
  }
  const unsure = whoVaries(nights);
  const sideOf = (way: number): Side => {
    const mine = nights.filter((_, i) => signOf(all[i]!) === way);
    const x = inAll(mine);
    return { n: mine.length, by: x.by, changes: x.changes };
  };
  return { better: 0, by: 0, torn: true, ...(unsure !== undefined && { unsure }), split: { better: sideOf(1), worse: sideOf(-1) }, nights: n, changes: [] };
}
