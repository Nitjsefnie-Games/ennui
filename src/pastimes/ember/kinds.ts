import type { Ctx } from '../../core/types.ts';
import { shine } from './guests.ts';
import { doubled } from './post.ts';
import type { Ember } from './rules.ts';
import { tell } from './tongue.ts';

/**
 * What kind of candle it is, and so how it burns. There is only the plain one ('') until somebody has watched it to its end and has poured the next. `same` is the plain one
 * once more, for whoever has asked for it.
 */
export type Kind = '' | 'same' | 'two' | 'bees' | 'thick';

/** The second wick, for a candle that has one. `wick` in the state is the other, which burns whenever any of it does. */
export interface Second {
  lit: boolean;
  wick: number;
  /** Whether it is the one on the right. */
  right: boolean;
}

interface Way {
  /** What each wick takes in a beat, and what it takes once it is too long. */
  eats: number;
  greedy: number;
  /** How much a wick grows in a beat, and from what length on it smokes. */
  grows: number;
  long: number;
}
const PLAIN: Way = { eats: 20, greedy: 36, grows: 22, long: 700 };
export const WAYS: Readonly<Record<Kind, Way>> = {
  '': PLAIN,
  same: PLAIN,
  two: PLAIN,
  bees: { eats: 8, greedy: 12, grows: 8, long: 900 },
  thick: { eats: 38, greedy: 58, grows: 45, long: 700 },
};

/** How long a wick has to be for its flame to reach over to the other. */
export const REACH = 350;
/** Beats a thick wick takes until all of it burns, and one that has gone under. At first there is so much of a flame, of a hundred. */
const CATCHES = 8;
const DRIES = 26;
const AT_FIRST = 40;
/** So tall a flame of it no draught puts out. */
const STANDS = 700;
/** What melts of a thick candle in a beat, and how much of that a handful of cold tallow sets again. */
const MELTS = 38;
const SETS = 700;
/** The light of beeswax when it lies flat, the least and the most there is of it otherwise, and what each beat adds in which nobody has done anything to it. */
const LOW = 160;
const SHY = 330;
const PROUD = 920;
const PEACE = 15;
/** Beats for which a flame lies flat after a sigh, and after a gust, with the one in which that comes. */
const FLAT = [0, 2, 4] as const;

/** What one lamp down there comes to. */
const LAMP = 12;

const tall = (wick: number): number => (wick < 700 ? 250 + Math.floor((wick * 3) / 4) : 775 - Math.floor(((wick - 700) * 3) / 2));

/** What there is only of a kind, as it is when nothing has happened to it yet. */
export const freshly = (kind: Kind): Pick<Ember, 'kind' | 'two' | 'pool' | 'wet' | 'calm' | 'flat'> => ({ kind, two: kind === 'two' ? { lit: true, wick: 300, right: true } : null, pool: 0, wet: false, calm: 0, flat: 0 });

/** The longest of what burns. */
export const longest = (s: Ember): number => (s.two?.lit ? Math.max(s.wick, s.two.wick) : s.wick);
export const smokes = (s: Ember): boolean => longest(s) >= WAYS[s.kind].long;

function height(s: Ember): number {
  switch (s.kind) {
    case 'two': return Math.floor(((tall(s.wick) + (s.two!.lit ? tall(s.two!.wick) : 0)) * 5) / 8);
    case 'bees': return s.flat > 0 ? LOW : Math.max(LOW, Math.min(PROUD, SHY + s.calm * PEACE) - Math.max(0, s.wick - 900) * 4);
    case 'thick': {
      const slow = s.wet ? DRIES : CATCHES;
      const burns = AT_FIRST + Math.floor(((100 - AT_FIRST) * Math.min(slow, s.steady)) / slow);
      return Math.floor((Math.min(1000, Math.floor((tall(s.wick) * 5) / 4)) * burns) / 100);
    }
    default: return tall(s.wick);
  }
}
export function flame(s: Ember): number {
  if (!s.lit) return 0;
  // A long wick burns badly: more smoke than flame.
  const tall = shine(s.guests, s.wax < 150 ? Math.floor((height(s) * (s.wax + 50)) / 200) : height(s));
  // And there is what they have left in their windows.
  return doubled(s, s.hall.lamps > 0 ? Math.min(1000, tall + s.hall.lamps * LAMP) : tall);
}

/** Each flame that there is, for whoever draws them: how long its wick is, and how tall it stands, 0 where it is out. The one on the left is first. */
export function flames(s: Ember): { wick: number; tall: number }[] {
  if (!s.two) return [{ wick: s.wick, tall: flame(s) }];
  const each = (lit: boolean, wick: number) => ({ wick, tall: lit ? Math.floor((tall(wick) * Math.min(200, s.wax + 50)) / 200) : 0 });
  const both = [each(s.lit, s.wick), each(s.two.lit, s.two.wick)];
  return s.two.right ? both : both.reverse();
}

/** One of two has gone out: the first, if so it says, and then the other takes its place. */
export function oneOut(s: Ember, ctx: Ctx, first: boolean, how: string, about?: string) {
  const two = s.two!;
  if (first) [s.wick, two.wick, two.right] = [two.wick, s.wick, !two.right];
  two.lit = false;
  s.stale = 0;
  ctx.first('failure', how);
  tell(s, ctx, how, 5, about);
  if (s.wick >= REACH) ctx.signal('half');
}

/** What a beat does to it beyond what it does to any candle. Says whether it has gone out over it, and how. */
export function goesOn(s: Ember, ctx: Ctx, wick: number): string | undefined {
  if (s.two?.lit) s.two.wick = Math.min(1000, s.two.wick + WAYS.two.grows);
  // Whoever could light it is told when they can.
  else if (s.two && ((wick < REACH && s.wick >= REACH) || (s.wick >= REACH && s.steady % 12 === 0))) ctx.signal('half');
  if (s.kind === 'bees') {
    s.calm = Math.min(200, s.calm + 1);
    s.flat = Math.max(0, s.flat - 1);
  }
  if (s.kind === 'thick') {
    s.pool = Math.min(1050, s.pool + MELTS);
    if (s.steady >= DRIES) s.wet = false;
    if (s.pool > s.wick) return 'sunk';
  }
  return undefined;
}

/** A draught arrives at a flame that nobody shields. True where that was all that came of it. */
export function leans(s: Ember, ctx: Ctx): boolean {
  if (s.two?.lit) {
    const first = ctx.roll(3, 2) === 0;
    if (s.force === 1 && tall(first ? s.wick : s.two.wick) >= 400) tell(s, ctx, 'weathered', 3, 'draught');
    else oneOut(s, ctx, first, 'halved', 'draught');
    return true;
  }
  if (s.kind === 'thick' && flame(s) >= STANDS) {
    tell(s, ctx, 'weathered', 3, 'draught');
    return true;
  }
  if (s.kind !== 'bees' || s.force > 2) return false;
  s.flat = FLAT[s.force as 1 | 2];
  tell(s, ctx, 'flat', 3, 'draught');
  return true;
}

/** Somebody has done something to it, or means to. */
export function disturbed(s: Ember) {
  s.calm = Math.floor(s.calm / 2);
}
/** So long it has to have been left alone before it minds. */
const TRUSTS = 20;
/** A hand is put round it. */
export function startle(s: Ember, ctx: Ctx) {
  if (s.kind === 'bees' && s.calm >= TRUSTS) tell(s, ctx, 'shy', 4);
  disturbed(s);
}
/** Cold tallow has been put in. */
export function sets(s: Ember, n: number) {
  if (s.kind === 'thick') s.pool = Math.max(0, s.pool - Math.floor((n * SETS) / 500));
}
