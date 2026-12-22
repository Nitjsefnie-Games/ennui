import type { Args, Ctx } from '../core/types.ts';

/**
 * What the players of the boredom test are told about a pastime beyond its contract. It is kept in the pastime's folder
 * as `hint.ts` and exported as `hint`. The game never loads it.
 */
export interface Hint<S> {
  /** How well things go there, 0 … 1000. Without it, only what goes wrong is counted. */
  fares?(s: S): number;
  /**
   * What somebody good at it does about a signal, or unasked when there is none: a deed on offer, with the arguments
   * a hand would give. `undefined` leaves it alone. Without `play`, the players try everything on offer in turn.
   */
  play?(s: S, ctx: Ctx, call?: { key: string; subject: string }): { key: string; args?: Args } | undefined;
}
