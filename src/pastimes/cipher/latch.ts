import type { Ctx, DeedSpec, TaleSpec, Tick } from '../../core/types.ts';
import { busyElsewhere, savesForTwo } from '../gifts.ts';
import type { Cipher } from './rules.ts';

/**
 * The cat would like to go out. It has sat before the door in the wall for some three thousand years, and a cat does not go through a door that is open: somebody has to hold it until it has made up its mind. Then it is out, on every page and in every life after that, and
 * is on the wall still. What it does out there is in `src/twists/cat.ts`.
 */
export interface Latch {
  /** When it began to scratch, or -1, and seconds of somebody looking since anything else that takes a great deal was settled. */
  open: Tick;
  rest: number;
  put: boolean;
  /** The hinges are cut. */
  hinged: boolean;
  out: boolean;
}
export const noLatch = (): Latch => ({ open: -1, rest: 0, put: false, hinged: false, out: false });

/** What it takes to hold a door until it is light. */
export const HOLDS = 100;
const PAUSE = 120;
/** For so long somebody cuts hinges, by the clock, since nothing goes on here while nobody looks. Others wait with theirs until that is done. */
const HINGES = 600;

/** Seconds until they are cut. */
export const hingesIn = ({ latch }: Cipher, now: Tick): number => Math.max(0, latch.open + HINGES - now);
export const scratches = ({ latch }: Cipher): boolean => latch.open >= 0 && !latch.out;
export const begs = (s: Cipher): boolean => scratches(s) && !s.latch.put && !s.latch.hinged;
/** What no habit touches. */
export const reserved = (s: Cipher): number => (scratches(s) && s.latch.put ? HOLDS : 0);
/** Seconds of company until it scratches, if nothing else that takes as much comes between. */
export const scratchesIn = ({ latch }: Cipher): number => PAUSE - latch.rest;
/** One more beat with somebody there. `done`: they have been through all that the wall has to say. */
export function mews(s: Cipher, ctx: Ctx, ticks: number, done: boolean): void {
  const { latch } = s;
  if (latch.open >= 0) latch.hinged ||= hingesIn(s, ctx.now) === 0;
  if (latch.open >= 0 || latch.out || !done || !s.own) return;
  // In another life somebody may have held it for it already.
  if (ctx.world('loose', false)) return void (latch.out = true);
  latch.rest = busyElsewhere(ctx, 'carving') ? 0 : latch.rest + ticks;
  if (savesForTwo(ctx, 'chalked') || latch.rest < PAUSE || s.yard.cat.n === 0) return;
  latch.open = ctx.now;
  ctx.tell('scratches', 14);
}

const DOOR = [{ value: 'door', say: 'the door in the wall' }];
const NONE: typeof DOOR = [];
export const latchDeeds: Readonly<Record<string, DeedSpec<Cipher>>> = {
  ...Object.fromEntries(([['will', 'say that you will hold {what}', true], ['wont', 'say that nobody is going to hold {what} yet', false]] as const).map(([key, say, put]): [string, DeedSpec<Cipher>] => {
    const open = (s: Cipher) => scratches(s) && s.latch.put !== put;
    return [key, {
      say, handOnly: true, light: true, needs: scratches,
      slots: [{ name: 'what', options: (s) => (open(s) ? DOOR : NONE) }],
      can: (s, { what }) => open(s) && what === 'door',
      act(s, _, ctx) {
        s.latch.put = put;
        ctx.tell(put ? 'cat-told' : 'cat-untold', 9);
        return true;
      },
    }];
  })),
  hold: {
    say: 'hold {what} until it is light', handOnly: true, light: true, needs: scratches,
    costs: () => `${HOLDS} ennui`,
    slots: [{ name: 'what', options: (s) => (scratches(s) ? DOOR : NONE) }],
    can: (s, { what }, ctx) => scratches(s) && s.latch.hinged && what === 'door' && ctx.ennui >= HOLDS,
    act(s, _, ctx) {
      ctx.spend(HOLDS, 'to hold a door');
      Object.assign(s.latch, { out: true, put: false });
      ctx.first('rule', 'let-out');
      ctx.tell('let-out', 16);
      return true;
    },
  },
};
export const latchTales: Readonly<Record<string, TaleSpec<Cipher>>> = {
  scratches: { stays: scratches, say: [() => 'Something is scratching at the door in the wall, from this side. It is the cat. It has sat in front of that door for some three thousand years, and would like to go out. The hinges are only painted on. Whoever carves has sighed, and has begun to cut real ones.'] },
  'cat-told': { say: [() => 'You have told the cat that you will hold the door. It has shut one eye, and has not moved from there.'] },
  'cat-untold': { say: [() => 'You have told the cat that it will have to wait. It has looked at you as one looks at the weather.'] },
  'let-out': { say: [() => 'You have held the door. The cat has sat down in it. It has looked out, and has looked in, and has washed, and it has got light. Then it went out past you, as if it had been you who was keeping it. It is still on the wall as well. Nobody has brought that up.'] },
};
