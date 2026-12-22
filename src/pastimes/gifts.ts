/**
 * What pastimes give each other through `ctx.world`, by name. A pastime that gives something adds it here, so the next
 * one can be written against it before the two ever meet.
 */
export interface Gifts {
  /** 0 … 1000: how much light there is to live by. */
  light: number;
  /** 0 … 900: how deep the winter is. */
  cold: number;
}
