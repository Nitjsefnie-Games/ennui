import type { Ctx, DeedSpec, Habit, TaleSpec } from '../../core/types.ts';
import type { Ember } from './rules.ts';

/**
 * Once habits look after the candle nobody needs a hand there, and whoever sits beside it looks at the wall for want of anything else. Three things throw a shadow on it, and one of them is not in the room.
 * Whoever finds out which hears the knock soon after that. Whoever does not hears it all the same, once it has burnt for long enough.
 */
export type Shade = 'chair' | 'jug' | 'coat';
export interface Idle {
  /** What has not been looked at closely yet. */
  left: Shade[];
  /** Beats until the knock, or 0 for as long as nobody has found out. */
  knock: number;
}

/** So many of the things that are done to a candle are done by habits, and beats of a flame until a hand notices. */
const THREE = 3;
const NOTICES = 5;
/** Beats from the coat to the knock. */
const SOON = 3;
const ALL: readonly { value: Shade; say: string }[] = [{ value: 'chair', say: 'the chair' }, { value: 'jug', say: 'the jug' }, { value: 'coat', say: 'your coat' }];

/** What habits see to here, each once. */
export const seenTo = (habits: readonly Habit[]): Set<string> => new Set(habits.flatMap((h) => (h.on ? h.dos.filter((d) => d.p === 'ember').map((d) => d.key) : [])));

/** One more beat of whoever has not seen anything on the wall yet. Whether it knocks now. */
export function sitsIdle(s: Ember, ctx: Ctx): boolean {
  if (!s.lit || s.met.shadow || ctx.again > 0) return false;
  if (s.idle) return s.idle.knock > 0 && --s.idle.knock === 0;
  if (s.steady < NOTICES || !ctx.looked || seenTo(ctx.habits).size < THREE) return false;
  s.idle = { left: ALL.map((x) => x.value), knock: 0 };
  ctx.tell('idle', 9);
  return false;
}
/** What there is to be looked at more closely. */
export const shades = (s: Ember): readonly Shade[] => (s.idle && s.idle.knock === 0 && s.lit && !s.met.shadow ? s.idle.left : []);

export const isIdle = (s: Ember): boolean => s.idle !== null;
const NONE: typeof ALL = [];
export const idleDeeds: Readonly<Record<string, DeedSpec<Ember>>> = {
  peer: {
    say: 'look more closely at {what}', handOnly: true, light: true, needs: isIdle,
    slots: [{ name: 'what', options: (s) => (isIdle(s) ? ALL.filter((x) => shades(s).includes(x.value)) : NONE) }],
    can: (s, { what }) => shades(s).includes(what as Shade),
    act(s, { what }, ctx) {
      const idle = s.idle!;
      idle.left = idle.left.filter((x) => x !== what);
      if (what === 'coat') idle.knock = SOON;
      ctx.tell(`shade-${what}`, 9);
      return what === 'coat';
    },
  },
};
export const idleTales: Readonly<Record<string, TaleSpec<Ember>>> = {
  idle: { say: [() => 'Your habits look after it, and your hands lie in your lap. So you look at the wall for once. There is the chair, and the jug, and your coat on its hook.'] },
  'shade-chair': { say: [() => 'You are sitting on it. On the wall it has six legs, and two of those are yours.'] },
  'shade-jug': { say: [() => 'The jug stands on the sill, where it has always stood. Its shadow looks a good deal fuller than it is.'] },
  'shade-coat': { say: [() => 'You get up to feel for it. There is no hook there, and you have not had a coat for two hundred years. There is a shadow on the wall that nothing in this room is casting.'] },
};
