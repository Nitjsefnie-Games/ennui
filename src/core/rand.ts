/** Stirs one more number into a 32-bit mix. */
function stir(h: number, part: number): number {
  h = Math.imul(h ^ part, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return h ^ (h >>> 16);
}

/**
 * A 32-bit mix of its arguments. Chance is looked up, never consumed, so nothing the player does can shift it. They are
 * counted out and not a list, which would be a new one for every question asked in a month.
 */
export function mix(a: number, b: number, c?: number, d?: number): number {
  let h = stir(stir(0x9e3779b9, a), b);
  if (c !== undefined) h = stir(h, c);
  if (d !== undefined) h = stir(h, d);
  return h >>> 0;
}
