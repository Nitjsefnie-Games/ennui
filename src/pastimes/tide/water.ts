/** The ground and the water on it: whole numbers only, and the same three rules for every cell. */

export const W = 12;
export const H = 16;
export const N = W * H;
/** A tide is ninety-six moments of a second each. With nobody about it goes in steps of twelve, and takes seventy minutes. */
export const TIDE = 96;
/** Where the sea's own row begins. */
export const SEA = N - W;

export interface Land {
  /** 0 … 1000 for every cell, row by row from the hills down to the sea. */
  ground: number[];
  /** How deep the water is. */
  water: number[];
  /** 0 … 8: how thick the reeds stand. They hold the ground they stand on. */
  reeds: number[];
  /** Cells with a door, which lets water out towards the sea and not back, and with a stone, which stays as it is. Or less than 0. */
  door: number;
  stone: number;
  /** For how many tides more the roots under it hold what has been heaped up there: neither water nor its own weight moves it. */
  firm: number[];
}

/** Shallower water than this moves less of itself. */
const DEEP = 128;
/** The steepest that ground stands, dry and with water at its foot. */
const STEEP = 170;
const SOAKED = 120;
/** The bottom row is the sea, and the sea keeps nothing it is given. */
const BED = 90;
/** The hills on either side, which no river gets through. */
const HILLS = [150, 60, 20, 0, 0, 0, 0, 0, 0, 20, 60, 150];
const BASE = Array.from({ length: N }, (_, i) => 640 - Math.floor(i / W) * 34 + (i < SEA ? HILLS[i % W]! : 0));
export const base = (i: number): number => BASE[i]!;
const ROCK = 40;

/** Lays ground down, or takes it away. What the stone stands on stays as it is, and the sea keeps nothing. */
export function lay(l: Land, i: number, by: number) {
  if (i >= 0 && i < SEA && i !== l.stone) l.ground[i] = Math.max(10, Math.min(1000, l.ground[i]! + by));
}

/** What runs from one cell to its neighbour in one pass: less than 0 when it runs the other way. */
export function flow(l: Land, i: number, j: number): number {
  const wi = l.water[i]!;
  const wj = l.water[j]!;
  const drop = l.ground[i]! + wi - l.ground[j]! - wj;
  if (drop < 0 && i === l.door && j === i + W) return 0;
  const w = drop > 0 ? wi : wj;
  const q = Math.min(w, ((drop > 0 ? drop : -drop) * Math.min(w, DEEP)) >> 8);
  return drop > 0 ? q : -q;
}

/** Water runs down, by the same sum as `flow`, written out because it is done millions of times in a month. From the sea upwards, so that a river finds its way one cell at a time and the tide does not. */
export function run(l: Land, sea: number): void {
  const { ground, water, door } = l;
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    const i = y * W + x;
    const gi = ground[i]!;
    let wi = water[i]!;
    const was = wi;
    if (x !== W - 1) {
      const wj = water[i + 1]!;
      const drop = gi + wi - ground[i + 1]! - wj;
      if (drop > 0) {
        if (wi !== 0) {
          const q = (drop * (wi < DEEP ? wi : DEEP)) >> 8;
          const m = q < wi ? q : wi;
          wi -= m;
          water[i + 1] = wj + m;
        }
      } else if (wj !== 0) {
        const q = ((0 - drop) * (wj < DEEP ? wj : DEEP)) >> 8;
        const m = q < wj ? q : wj;
        wi += m;
        water[i + 1] = wj - m;
      }
    }
    if (y < H - 1) {
      const wj = water[i + W]!;
      const drop = gi + wi - ground[i + W]! - wj;
      if (drop > 0) {
        if (wi !== 0) {
          const q = (drop * (wi < DEEP ? wi : DEEP)) >> 8;
          const m = q < wi ? q : wi;
          wi -= m;
          water[i + W] = wj + m;
        }
      } else if (wj !== 0 && i !== door) {
        const q = ((0 - drop) * (wj < DEEP ? wj : DEEP)) >> 8;
        const m = q < wj ? q : wj;
        wi += m;
        water[i + W] = wj - m;
      }
    }
    if (wi !== was) water[i] = wi;
  }
  for (let i = SEA; i < N; i++) water[i] = Math.max(0, sea - ground[i]!);
}

/** Running water takes ground along and lays it down where it slows. Ground that is too steep slides. `kept` stays as it is, as what the stone stands on does. */
export function carve(l: Land, kept = -1): void {
  const { ground, water, reeds, stone, firm } = l;
  for (let i = 0; i < SEA; i++) {
    const wi = water[i]!;
    for (let j = i % W === W - 1 ? i + W : i + 1; ; j = i + W) {
      const wj = water[j]!;
      const gi = ground[i]!;
      const gj = ground[j]!;
      let m = 0;
      let lean = gi - gj;
      if (wi !== 0 || wj !== 0) {
        const drop = lean + wi - wj;
        const w = drop > 0 ? wi : wj;
        if (w !== 0) {
          const fall = drop > 0 ? drop : -drop;
          let q = (fall * (w < DEEP ? w : DEEP)) >> 8;
          if (q > w) q = w;
          if (q > 1) {
            m = (q * q * (fall < 96 ? fall : 96)) >> (reeds[drop > 0 ? i : j] === 0 ? 9 : 12);
            if (m > 12) m = 12;
            // Not `-m`: of nothing that is a zero that the engine keeps as a fraction, and the sums after it as well.
            if (drop < 0) m = 0 - m;
            lean -= 2 * m;
          }
        }
      }
      const steep = lean > 0 ? lean : -lean;
      if (steep > SOAKED) {
        const most = (wi > 8 || wj > 8 ? SOAKED : STEEP) + reeds[lean > 0 ? i : j]! * 12;
        if (steep > most) m += lean > 0 ? (lean - most + 3) >> 2 : -((-lean - most + 3) >> 2);
      }
      if (m !== 0 && i !== stone && j !== stone && i !== kept && j !== kept && firm[i] === 0 && (j >= SEA || firm[j] === 0)) {
        ground[i] = gi - m;
        ground[j] = gj + m;
      }
      if (j === i + W) break;
    }
  }
  for (let i = SEA; i < N; i++) if (ground[i]! > BED) ground[i] = Math.max(BED, ground[i]! - 20);
  for (let i = 0; i < SEA; i += W) {
    if (ground[i]! < base(i) - ROCK) ground[i] = base(i) - ROCK;
    if (ground[i + W - 1]! < base(i + W - 1) - ROCK) ground[i + W - 1] = base(i + W - 1) - ROCK;
  }
}

/** What was worked out last, for whoever asks the same again: what looks ahead does so moments before it comes. */
export function recall<T>(): (of: readonly unknown[], work: () => T) => T {
  let last: { of: string; is: T } | undefined;
  return (of, work) => {
    const key = of.join();
    if (last?.of !== key) last = { of: key, is: work() };
    return last.is;
  };
}
