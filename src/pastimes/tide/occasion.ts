import type { Ctx, TaleData } from '../../core/types.ts';
import { afloat, close, FEW, fresh, high, HIGH, river, road, sea, STEADY, tideNo, WHERE, type Dweller, type Kind, type Tide } from './rules.ts';
import { SEA, TIDE, W } from './water.ts';

/** What else is so at the moment at which something is told, for whoever is there to hear it. A word that is not so is left out. */

/** Why one of them has gone: somebody dug or put something down beside it, shouted, or went in after the otter; it was eaten, or under water; it had done what it came for; or the place is no longer what it was. */
export type Why = 'dug' | 'heaped' | 'bell' | 'door' | 'stone' | 'stick' | 'shout' | 'fetch' | 'eaten' | 'drowned' | 'done' | 'died' | 'place';
/** What the shore remembers of one that has gone. */
export interface Past {
  why: Why;
  /** Whether it was the doing of a hand. */
  hand: boolean;
  /** Where it was, how high that was, and who it was in pastime 2. */
  at: number;
  high: number;
  id: number;
  /** How often it was a habit that drove it off, and how often it has gone for each reason. */
  drills: number;
  n: Partial<Record<Why, number>>;
  /** What went over the nest, how many spadefuls more would have kept it dry, and whether a habit had just dug there. */
  short?: { by: 'river' | 'sea'; more: number; cut: boolean };
}

const yes = (all: Readonly<Record<string, unknown>>): TaleData => Object.fromEntries(Object.entries(all).filter(([, x]) => x).map(([key, x]) => [key, x === true ? 1 : (x as string | number)]));
/** Whether there is a young one on the nest, and no egg any more. */
export const hatched = (s: Tide, swan: Dweller): boolean => tideNo(s) - swan.since >= 6;
const thick = (s: Tide) => s.reeds.filter((r) => r >= 3).length;

/** Who is there. Somebody without a name cannot be spoken of in the middle of a sentence. */
export const others = (s: Tide): TaleData => yes({ ...Object.fromEntries((['crab', 'heron', 'swan', 'eel', 'beaver', 'otter'] as const).map((kind) => [kind, !!s.folk[kind]])), hut: (s.folk.folk?.id ?? 0) > 0 && s.folk.folk!.name });
/** What there is to say about the water, and what stands in its way. */
export const weather = (s: Tide, ctx: Ctx): TaleData => ({
  ...others(s),
  ...yes({
    egg: s.folk.swan && !hatched(s, s.folk.swan), choked: road(s).some((i) => i >= W && i < SEA && s.water[i] === 0), thin: !high(s) && river(s) < STEADY - 3, broad: !high(s) && river(s) > STEADY + 3, empty: s.bucket === '', winter: ctx.world('winter', false), drawn: s.drawn, door: s.door >= 0, glint: s.glint !== '',
  }),
});

/** The river has moved over: `beds` are where it came in before, the last one first. */
export const moved = (s: Tide): TaleData => ({
  ...others(s),
  ...yes({ home: s.post?.home === s.spring, back: s.beds[1] === s.spring, edge: s.spring <= 3 || s.spring >= 8, first: s.first.length >= 3 && s.first[0]! % W === s.spring, habit: Object.keys(s.uses).some((card) => card.endsWith('|@bar')) }),
});

/** A bank has gone that was so old. */
export const broke = (s: Tide, at: number, since: number): TaleData => {
  const tides = Math.floor((s.t - since) / TIDE);
  return yes({
    young: tides < 1, tides: tides >= 4 && (FEW[tides] ?? 'a great many'), crab: s.folk.crab?.at === at, otter: s.folk.otter && close(s.folk.otter.at, at), high: high(s),
    bare: !s.reeds.some((r, i) => r > 0 && close(i, at)),
  });
};

/** The beaver has built here. `was` is where it did so the last time. */
export const dams = (s: Tide, at: number, was: number): TaleData => {
  const dug = s.dug.at >= 0 && s.t - s.dug.t <= TIDE && close(s.dug.at, at);
  return { ...others(s), ...yes({ same: was === at, over: was !== at, habit: dug && s.dug.habit, hand: dug && !s.dug.habit, few: thick(s) < 6, door: s.door >= 0, choked: s.choked }) };
};

export const island = (s: Tide): TaleData => yes({
  stone: s.stone === s.isle, heap: s.banks.some((b) => b.at === s.isle), nest: s.folk.swan && s.folk.swan.at !== s.isle, vacant: !s.folk.swan && s.met.includes('swan'),
});

/** The water has gone over the nest. */
export function nest(s: Tide, d: Dweller): TaleData {
  const [n, tides] = [tideNo(s), tideNo(s) - d.since];
  const sent = sea(s) + 12 >= s.ground[d.at]!;
  return yes({
    times: s.past.swan?.n.drowned ?? 0, nearly: tides === 5, soon: tides < 2, big: sent && HIGH[n % HIGH.length]! > 225, river: !sent && high(s),
  });
}

/** One of them is about to go, or has been disturbed. */
export function going(s: Tide, kind: Kind, d: Dweller): TaleData {
  if (kind !== 'heron') return {};
  const [water, reeds] = [s.water[d.at]!, s.reeds[d.at]!];
  return yes({ salt: !fresh(s, d.at), dry: water <= 8, deep: water >= 190, reeds: reeds >= 6 });
}
export const disturbed = (s: Tide, ctx: Ctx, d: Dweller, why: Why): TaleData => {
  const tides = tideNo(s) - d.since;
  const { heron } = s.past;
  return { ...others(s), why, ...yes({ hand: ctx.habit === 0, habit: ctx.habit > 0, again: heron?.hand && ctx.habit === 0, times: heron?.drills ?? 0, soon: tides < 2, long: tides >= 4 }) };
};

/** One of them is back, and this is what it has not forgotten. */
export function back(s: Tide, ctx: Ctx, kind: Kind, at: number, id: number): TaleData {
  const was = s.past[kind];
  if (!was) return others(s);
  return {
    ...others(s), why: was.why, ...yes({
      hand: was.hand, same: was.at === at, other: was.at !== at, times: Object.values(was.n).reduce((a, b) => a + b, 0), drowned: was.n.drowned ?? 0,
      higher: s.ground[at]! > was.high + 15, low: s.ground[at]! <= was.high + 5, self: id > 0 && was.id === id, dark: ctx.world('light', 700) < 150, it: afloat(s),
    }),
  };
}

/** It has dug under this name, where it always does. */
export const dug = (s: Tide, at = ''): TaleData => ({ ...others(s), ...yes({ roots: s.bucket.includes('r'), at: WHERE[at]?.say }) });
