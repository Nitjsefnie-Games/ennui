import { copy } from './game.ts';
import type { Life, Pastime } from './types.ts';

/** What a hand has arranged in some stretch of time, by place and by the names in `Pastime.stands`: how each thing was before the hand, and how the hand left it. */
export type Arranged = Readonly<Record<string, Readonly<Record<string, readonly [was: string, is: string]>>>>;
/** Of that what still stood as the hand had left it, and how it was before. */
export type Stood = Readonly<Record<string, Readonly<Record<string, string>>>>;

type Known = ReadonlyMap<string, Pastime>;

/**
 * Adds what a deed of a hand has arranged, if it is one that arranges anything. What is as it was before the first of them is nothing. Where something else has changed it
 * between two of them, it begins anew: what that did is not the hand's.
 * shortcut: a habit that answers the deed within the same moment is taken for the hand; tell the two apart by `touches` once one of these deeds signals something.
 */
export function arrange(all: Arranged, pastimes: Known, { p, key }: { p: string; key: string }, before: Life, after: Life): Arranged {
  const stands = pastimes.get(p)?.stands;
  if (!stands?.by.includes(key)) return all;
  const [was, is] = [before, after].map((x) => stands.read(x.pastimes[p]!.s));
  const { [p]: mine = {}, ...others } = all;
  if (!was || !is) return others;
  const next = { ...mine };
  for (const thing of new Set([...Object.keys(was), ...Object.keys(is)])) {
    const now = is[thing] ?? '';
    if ((was[thing] ?? '') === now) continue;
    const old = mine[thing]?.[1] === (was[thing] ?? '') ? mine[thing] : undefined;
    next[thing] = [old?.[0] ?? was[thing] ?? '', now];
    if (next[thing][0] === now) delete next[thing];
  }
  return Object.keys(next).length > 0 ? { ...others, [p]: next } : others;
}

/** What of it is in a life as the hand had left it. Whatever something else has changed since is not the hand's any more. */
export function standing(all: Arranged, pastimes: Known, life: Life): Stood {
  return Object.fromEntries(Object.entries(all).flatMap(([p, things]) => {
    const is = life.pastimes[p] && pastimes.get(p)?.stands?.read(life.pastimes[p].s);
    const mine = Object.entries(things).flatMap(([thing, [was, left]]) => (is && (is[thing] ?? '') === left ? [[thing, was] as const] : []));
    return mine.length > 0 ? [[p, Object.fromEntries(mine)] as const] : [];
  }));
}

/** The same life, had no hand arranged that in this place. */
export function without(life: Life, pastimes: Known, p: string, was: Stood[string]): Life {
  const place = life.pastimes[p]!;
  const s = copy(place.s);
  pastimes.get(p)!.stands!.back(s, was);
  return { ...life, pastimes: { ...life.pastimes, [p]: { ...place, s } } };
}

/** Whether any of these things is in the one life as it was left in the other. */
export function isLeft(pastimes: Known, p: string, things: readonly string[], left: Life, life: Life): boolean {
  const [was, is] = [left, life].map((x) => pastimes.get(p)!.stands!.read(x.pastimes[p]!.s) ?? {}) as [Record<string, string>, Record<string, string>];
  return things.some((x) => (was[x] ?? '') === (is[x] ?? ''));
}
