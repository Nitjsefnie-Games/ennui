import { byHand, hears, newVoice, tongue, type Voice } from '../tongue.ts';
import type { Ctx, TaleData } from '../../core/types.ts';
import type { Ember } from './rules.ts';

/** What has been said here, and when a hand last did something: that has an answer. */
export interface Said extends Voice { hand: number }
export const nothingSaid = (): Said => ({ ...newVoice(), hand: -1 });

/** Seconds that count as a day: that is how long ago something is. */
const DAY = 600;
/** Seconds of company for which each time is worth a word, and nothing is told of any occasion: all of it is new. */
const NEW = 600;
const early = (s: Ember, ctx: Ctx): boolean => !ctx.folded || (s.kind === '' && s.end.sat < NEW);
/** What is worth less than this is never read out in the morning. */
const EVERYDAY = 4;
const { told, tell: speak } = tongue<Ember>({
  of: (s) => s.said,
  day: (s) => Math.floor(s.said.company / DAY),
  answers: (s, ctx) => early(s, ctx) || byHand(s.said, ctx),
  // What has gone well is to be seen, and needs no word that has been heard. What has gone wrong gets one.
  aside: ['lit', 'catches', 'kindled', 'weathered', 'barred', 'caught', 'waved', 'picked', 'joined', 'dog', 'dusk', 'flat', 'shy', 'moth', 'thief', 'fox', 'moth-again', 'thief-again', 'fox-again',
    'minds-draught', 'minds-cold', 'minds-waves', 'minds-wick', 'minds-clock', 'minds-claps', 'minds-supper', 'minds-who', 'minds-match', 'minds-blink'],
});
export { told };

/** Tells it in words that have not been heard for a while. `so` has been put together before anything changed, and the first time it is said plainly what happens. */
export function tell(s: Ember, ctx: Ctx, kind: string, w: number, about?: string, so?: TaleData): void {
  // Of an empty room it is read only that there was so much of it.
  if (w < EVERYDAY && !hears(ctx)) return ctx.tell(kind, w, undefined, about);
  speak(s, ctx, kind, w, s.said.told[kind] ? { ...so } : {}, about);
}
/** Whether anybody would notice what is only so at this moment. */
export const notes = (s: Ember, ctx: Ctx): boolean => !early(s, ctx) && hears(ctx);
/** A hand is doing something, or else a habit is. */
export function byThis(s: Ember, ctx: Ctx): void {
  if (ctx.habit === 0) s.said.hand = ctx.now;
}
