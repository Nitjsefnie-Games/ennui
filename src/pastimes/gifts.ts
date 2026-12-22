/**
 * What pastimes give each other through `ctx.world`, by name. A pastime that gives something adds it here, so the next
 * one can be written against it before the two ever meet.
 */
export interface Gifts {
  /** 0 … 1000: how much light there is to live by. */
  light: number;
  /** 0 … 900: how deep the winter is. */
  cold: number;
  /** Everyone alive in pastime 2: a name, a trait and a place, all from its `rules.ts`. */
  people: readonly { id: number; name: string; trait: string; at: string }[];
  /** How many have died there, ever. */
  deaths: number;
  /** Whether it is winter there. */
  winter: boolean;
  /** What pastime 3 is asked for most just now: a quality from its `goods.ts`. */
  wanted: string;
  /** 0 … 1000: how well the road there speaks of whoever keeps the table. */
  word: number;
  /** Whether the goat is there, and so nowhere else. */
  goat: boolean;
}
