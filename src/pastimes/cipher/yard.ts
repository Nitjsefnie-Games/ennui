import { isMade, partsOf, takesTwo, type Clause } from './tongue.ts';

/** What stands in the yard, from the left. Whoever eats without being told whom eats whatever is next to it. */
export const YARD = ['door', 'wind', 'fire', 'tree', 'bird', 'cat', 'water', 'moon'] as const;
export type Body = (typeof YARD)[number];
export interface It {
  /** 0 gone, 1 one of it, 2 many. */
  n: number;
  /** 0 small, 1 as it should be, 2 large. */
  big: number;
  up: boolean;
  awake: boolean;
}
export type Yard = Record<Body, It>;
export const isBody = (w: string): w is Body => (YARD as readonly string[]).includes(w);

export const bareYard = (): Yard => Object.fromEntries(YARD.map((w) => [w, { n: 0, big: 1, up: w === 'moon', awake: false }])) as Yard;
/** Written out, since a dozen are made for every stone. */
export const twin = (y: Yard): Yard => ({
  door: { ...y.door }, wind: { ...y.wind }, fire: { ...y.fire }, tree: { ...y.tree }, bird: { ...y.bird }, cat: { ...y.cat }, water: { ...y.water }, moon: { ...y.moon },
});
export const present = (y: Yard, w: Body): boolean => y[w].n > 0;
export const up = (y: Yard, w: Body): boolean => y[w].n > 0 && y[w].awake;
/** Whether signs can be told apart: by the fire, or by the moon where it belongs. */
export const lit = (y: Yard): boolean => up(y, 'fire') || (up(y, 'moon') && y.moon.up);

/** Whoever stands nearest and is not `w` itself. */
export function beside(y: Yard, w: Body): Body | undefined {
  const at = YARD.indexOf(w);
  return YARD.filter((x) => x !== w && present(y, x)).sort((a, b) => Math.abs(YARD.indexOf(a) - at) - Math.abs(YARD.indexOf(b) - at))[0];
}

/** Does one thing to one of them. False when there was nobody to do it, or nobody to do it to. */
export function apply(y: Yard, c: Clause): boolean {
  const { w, d, o, many } = c;
  if (isMade(d)) return partsOf(d).map((x) => apply(y, { ...c, d: x })).includes(true);
  if (w === '' || !isBody(w)) return true;
  const it = y[w];
  if (d === 'come') {
    // Whoever comes back is themselves again.
    if (it.n === 0) Object.assign(it, { big: 1, up: w === 'moon' });
    it.n = many ? 2 : Math.max(1, it.n);
    it.awake = true;
    return true;
  }
  if (it.n === 0) return false;
  const whom = takesTwo(d) ? (o === '' && d === 'eat' ? beside(y, w) : o) : '';
  switch (d) {
    case '': it.awake = true; break;
    case 'go': it.n = 0; it.awake = false; break;
    case 'sleep': it.awake = false; break;
    case 'grow': it.big = Math.min(2, it.big + 1); break;
    case 'shrink':
      if (it.big === 0) Object.assign(it, { n: 0, awake: false });
      else it.big -= 1;
      break;
    case 'rise': it.up = true; break;
    case 'fall': it.up = false; break;
    case 'sing': for (const x of YARD) if (y[x].n > 0) y[x].awake = true; break;
    case 'eat':
      if (whom === '' || whom === undefined) return false;
      if (whom === w) it.n = 1;
      else if (isBody(whom)) {
        if (y[whom].n === 0) return false;
        Object.assign(y[whom], { n: 0, awake: false });
        it.big = Math.min(2, it.big + 1);
      }
      break;
    case 'become':
      if (whom === '' || whom === undefined || whom === w) break;
      if (isBody(whom)) Object.assign(y[whom], { n: Math.max(it.n, y[whom].n), big: it.big, up: it.up, awake: true });
      Object.assign(it, { n: 0, awake: false });
      break;
  }
  return true;
}

/** What each of them is worth to whoever has to live here: that it is there, and that it is awake. */
const WORTH: Record<Body, readonly [number, number]> = {
  fire: [6, 30], tree: [14, 4], bird: [12, 4], water: [10, 2], moon: [4, 6], cat: [6, 2], door: [4, 0], wind: [0, 0],
};
/** What of the yard there is, going by what of it has ever been heard of, and what is wrong with it. `most` is what there could be. */
export function stands(y: Yard, known: readonly string[]) {
  let [there, awake, fire, most] = [0, 0, 0, 1];
  for (const w of YARD) {
    if (!known.includes(w)) continue;
    const [is, wakes] = WORTH[w];
    most += is + wakes;
    if (y[w].n === 0) continue;
    if (w === 'fire') fire = is + (y[w].awake ? wakes : 0);
    else [there, awake] = [there + is, awake + (y[w].awake ? wakes : 0)];
  }
  let wild = 0;
  if (up(y, 'wind')) wild += 4 + y.wind.big * 3;
  if (present(y, 'water') && y.water.big === 2) wild += 8;
  if (present(y, 'fire') && y.fire.big !== 1) wild += 6;
  if (present(y, 'moon') && !y.moon.up) wild += 6;
  return { there, awake, fire, wild, most };
}
/** How well the yard stands, 0 … 1000. */
export function well(y: Yard, known: readonly string[]): number {
  const { there, awake, fire, wild, most } = stands(y, known);
  return Math.max(0, Math.floor(((there + awake + fire - wild) * 1000) / most));
}
