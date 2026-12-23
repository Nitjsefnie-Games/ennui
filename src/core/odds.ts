import { changes, gain, judge, MOVED, onAverage, type Change, type Fare, type Night } from './again.ts';
import { mix } from './rand.ts';
import type { Life } from './types.ts';

/** On so many other nights something is tried, and so many of them have to say the same. */
export const OTHERS = 4;
export const MOST = 3;

/**
 * By how much, of 1000, most nights have to go better or worse for something before that can be counted on. Of a thousand changes in the first evenings of simulated lives, one that was said to
 * come to this much did so in the night to come nine times of ten and the opposite once in fifteen. Of what was said to come to less little more than half did, and nine of ten came to less than this.
 */
export const COUNTS = 50;

/** What something comes to on most nights, whatever came of it on one. */
export interface Odds {
  /** Whether most nights go better (1) or worse (-1) for it, and by how much, of 1000. Nothing where most of them come to the same. */
  better: -1 | 0 | 1;
  by: number;
  /** They do not agree, and nobody can say what comes of it. */
  torn?: true;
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
export type Brief = Fare & Pick<Night, 'counts' | 'signals'> & { calls: Asks };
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
export const inBrief = ({ fared, parts, wrongs, counts, signals, calls }: Night): Brief => {
  const means = (of: Readonly<Record<string, readonly number[]>>) => Object.fromEntries(Object.entries(of).map(([key, all]) => [key, [all.reduce((sum, v) => sum + v, 0) / Math.max(1, all.length)]]));
  return {
    fared: Object.fromEntries(Object.entries(fared).map(([p, all]) => [p, [onAverage(all)]])),
    parts: Object.fromEntries(Object.entries(parts).map(([p, all]) => [p, means(all)])), wrongs: { length: wrongs.length }, counts, signals, calls: asksIn(calls),
  };
};

/** So many times more or less often something has to happen in all of the nights together, and by such a share of how often it does, to be worth a word. */
const MORE = { times: 4, share: 0.25 };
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
  const clear = was !== now && Math.abs(by) >= MORE.times && Math.abs(by) >= most * share && times.every(([a, b]) => (b - a) * by > 0);
  return { was, now, much: clear ? Math.abs(by) / Math.sqrt(most) : 0 };
}

/** Several nights as if they were one: each of them is one look at it. */
function asOne(nights: readonly Fare[]): Fare {
  const all = (of: (x: Fare) => Readonly<Record<string, readonly number[]>> | undefined) =>
    Object.fromEntries([...new Set(nights.flatMap((x) => Object.keys(of(x) ?? {})))].map((key) => [key, nights.map((x) => of(x)?.[key]?.[0] ?? 0)]));
  const fared = all((x) => x.fared);
  return { fared, parts: Object.fromEntries(Object.keys(fared).map((p) => [p, all((x) => x.parts[p])])), wrongs: { length: nights.reduce((sum, x) => sum + x.wrongs.length, 0) } };
}

/** What those nights say, each as it was and with the change, once there are enough of them. The number is that of all of them, so that what two changes come to one after the other adds up. */
export function oddsOf(nights: readonly (readonly [was: Fare, now: Fare])[]): Odds | undefined {
  if (nights.length < OTHERS) return undefined;
  const torn: Odds = { better: 0, by: 0, torn: true, changes: [] };
  const says = nights.map(([was, now]) => { const by = gain(was, now); return Math.abs(by) < MOVED ? 0 : Math.sign(by); });
  const better = ([1, -1, 0] as const).find((way) => says.filter((x) => x === way).length * OTHERS >= MOST * nights.length);
  if (better === undefined) return torn;
  if (better === 0) return { better, by: 0, changes: [] };
  const [was, now] = [0, 1].map((k) => asOne(nights.map((x) => x[k]!))) as [Fare, Fare];
  const by = gain(was, now);
  // Where one night weighs more than all the others together, nobody knows either.
  if (by * better < MOVED) return torn;
  // The morning after most nights is no one morning.
  return { better, by, changes: changes(was, now, judge(was, now).p).map((x) => ({ ...x, gone: false })) };
}
