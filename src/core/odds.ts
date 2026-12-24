import { changes, gain, gains, judge, MOVED, onAverage, type Change, type Fare, type Night } from './again.ts';
import { mix } from './rand.ts';
import type { Life } from './types.ts';

/** On so many other nights something is tried, and all of them have to say the same. Of 140 habits twelve did good or harm on each of four nights, and all of those did so over the eight nights after them. Of 22 that did on three of the four it was thirteen, and two did the opposite. */
export const OTHERS = 4;
/** Where three of four say the same, and it would be worth doing something about, it is asked of so many, and all but one have to say it. */
export const SURE = 8;
const NEARLY = 3;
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
export type Brief = Fare & Pick<Night, 'counts' | 'signals' | 'unanswered' | 'came' | 'lacked' | 'moved'> & { calls: Asks };
/** How often each habit was asked, by its number, and how often it did something then. */
export type Asks = Readonly<Record<number, readonly [asked: number, did: number]>>;
function asksIn(calls: Night['calls']): Asks {
  const all: Record<number, [number, number]> = {};
  for (const { h, did, by } of calls) if (by === undefined) {
    const mine = (all[h] ??= [0, 0]);
    mine[0] += 1;
    if (did.length > 0) mine[1] += 1;
  }
  return all;
}
export const inBrief = ({ fared, parts, wrongs, counts, signals, unanswered, came, lacked, moved, calls }: Night): Brief => {
  const means = (of: Readonly<Record<string, readonly number[]>>) => Object.fromEntries(Object.entries(of).map(([key, all]) => [key, [all.reduce((sum, v) => sum + v, 0) / Math.max(1, all.length)]]));
  return {
    fared: Object.fromEntries(Object.entries(fared).map(([p, all]) => [p, [onAverage(all)]])),
    parts: Object.fromEntries(Object.entries(parts).map(([p, all]) => [p, means(all)])), wrongs: { length: wrongs.length }, counts, signals, unanswered, came, lacked, moved, calls: asksIn(calls),
  };
};

/** So many times more or less often something has to happen in all of the nights together, by such a share of how often it does, and so much more than chance alone brings about, to be worth a word: what stood out by less than that on four nights was as often gone on the next eight. */
const MORE = { times: 4, share: 0.25, chance: 2.5 };
/**
 * What happens more often on every one of these nights, or less often on every one, for a change: whichever stands out the most, and how often on average. The night to come had
 * more of it, or less, as well in 80 of 100 changes in first evenings, and the opposite in 11, also where nobody could say whether the night was any better for it.
 */
export function moreOf(nights: readonly (readonly [was: Pick<Brief, 'counts'>, now: Pick<Brief, 'counts'>])[], may: (key: string) => boolean, share = MORE.share): { key: string; was: number; now: number } | undefined {
  const keys = new Set(nights.flatMap((x) => x.flatMap(({ counts: all }) => Object.keys(all))));
  const all = [...keys].flatMap((key) => {
    const { much, ...x } = standsOut(nights.map(([a, b]) => [a.counts[key] ?? 0, b.counts[key] ?? 0] as const), share);
    return much > 0 && may(key) ? [{ key, ...x, much }] : [];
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

/** By how much they go better or worse all together, and in what, down to changes of `least`. */
export function inAll(nights: readonly (readonly [was: Fare, now: Fare])[], least = MOVED): { by: number; changes: Change[] } {
  const [was, now] = [0, 1].map((k) => asOne(nights.map((x) => x[k]!))) as [Fare, Fare];
  // The morning after most nights is no one morning.
  return { by: gain(was, now), changes: changes(was, now, judge(was, now).p, least).map((x) => ({ ...x, gone: false })) };
}

/** By how much each of them goes better or worse, as far as that is any difference at all. */
const signs = (nights: readonly (readonly [was: Fare, now: Fare])[]): number[] => nights.map(([was, now]) => { const by = gain(was, now); return Math.abs(by) < MOVED ? 0 : Math.sign(by); });
/** Whether the first few leave it open: nearly all of them say the same, and it would be worth something. */
export function isOpen(nights: readonly (readonly [was: Fare, now: Fare])[]): boolean {
  const says = signs(nights);
  const by = nights.reduce((sum, [was, now]) => sum + gain(was, now), 0) / Math.max(1, nights.length);
  return nights.length === OTHERS && Math.abs(by) >= ACT && says.filter((x) => x === Math.sign(by)).length === NEARLY;
}
/** Whether these can still come to say anything, however those after them go: one of them alone may say something else. */
export const isHopeless = (nights: readonly (readonly [was: Fare, now: Fare])[]): boolean => { const says = signs(nights); return [1, -1].every((way) => says.filter((x) => x !== way).length > 1); };
/** The place whose nights go further apart, from the best to the worst for the change, than those of all others together. */
function whoVaries(nights: readonly (readonly [was: Fare, now: Fare])[]): string | undefined {
  const by = new Map<string, number[]>();
  for (const [was, now] of nights) for (const x of gains(was, now)) by.set(x.p, [...(by.get(x.p) ?? []), x.by]);
  const all = [...by].map(([p, of]) => ({ p, wide: Math.max(...of) - Math.min(...of) })).sort((a, b) => b.wide - a.wide);
  return all[0] && all[0].wide * 2 > all.reduce((sum, x) => sum + x.wide, 0) ? all[0].p : undefined;
}
/** What those nights say, each as it was and with the change, once there are enough of them. The number is that of all of them, so that what two changes come to one after the other adds up. */
export function oddsOf(nights: readonly (readonly [was: Fare, now: Fare])[]): Odds | undefined {
  const n = nights.length;
  if (n < OTHERS) return undefined;
  const unsure = whoVaries(nights);
  const says = signs(nights);
  const sideOf = (way: number): Side => {
    const mine = nights.filter((_, i) => says[i] === way);
    const { by, changes: what } = inAll(mine);
    return { n: mine.length, by, changes: what };
  };
  const torn = (): Odds => ({ better: 0, by: 0, torn: true, ...(unsure !== undefined && { unsure }), split: { better: sideOf(1), worse: sideOf(-1) }, nights: n, changes: [] });
  const those = (way: number) => says.filter((x) => x === way).length;
  const better = ([1, -1] as const).find((way) => those(way) >= n - Math.floor(n / SURE));
  if (better === undefined) return those(0) * OTHERS >= NEARLY * n ? { better: 0, by: 0, nights: n, changes: [] } : torn();
  const { by, changes: what } = inAll(nights);
  // One night that says something else has to weigh little beside the others.
  if (by * better < (those(better) === n ? MOVED : ACT)) return torn();
  return { better, by, nights: n, changes: what };
}
