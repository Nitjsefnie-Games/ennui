import { shapeOf, type Sign, type Single } from './tongue.ts';
import type { Body, It } from './yard.ts';

const ROUND = 'M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4';
/** The signs, in the order of `SHAPES`, as strokes on a square of 24. */
const PATHS = [
  'M4 6H20M4 6V18M8 6V18M12 6V18M16 6V18M20 6V18', 'M15 3V14A4.5 4.5 0 1 1 6 14', 'M8 3V21M16 3V21M8 8H16M8 12H16M8 16H16',
  'M12 21V3M6 3V7Q6 11 12 11Q18 11 18 7V3', 'M3 19H17Q21 19 21 15Q21 6 13 6Q6 6 6 12Q6 16 11 16Q15 16 15 13Q15 10.500 12 10.500', 'M12 21V4M5 11L12 4L19 11',
  'M5 4Q5 15 12 15Q19 15 19 4M12 15V20M8 20H16', 'M7 3Q21 12 7 21M7 3V21', 'M12 3L19 10L12 21L5 10ZM5 10H19', 'M7 3V21M7 12H17V21',
  'M12 10V21M12 15H17M12 20H16M12 3A3.500 3.500 0 1 0 12 10A3.500 3.500 0 1 0 12 3', 'M12 3L21 12L12 21L3 12ZM7.500 7.500L16.500 16.500M16.500 7.500L7.500 16.500',
  'M2 12Q12 2 22 12Q12 22 2 12M12 10A2 2 0 1 0 12 14A2 2 0 1 0 12 10', 'M5 4H19L16 20L12 12L8 20Z', 'M2 20H22M5 20V13Q12 3 19 13V20', 'M12 8V21M12 2Q7 5 12 8Q17 5 12 2',
  'M5 4H19L5 20H19Z', 'M6 3V21M6 4L19 8L6 12', 'M12 4V20M7 8H17M4 13Q5 20 12 20Q19 20 20 13', 'M3 8H21M6 8V20M18 8V20', ROUND, 'M12 3V21M4 9H20',
  'M3 20H8V15H13V10H18V5H22', 'M12 4V20M4 7H20M4 7V13M20 7V13M1.500 13H6.500M17.500 13H22.500', 'M4 10H20L17 20H7ZM7 10Q12 -1 17 10',
  'M12 3V14M4 20V14H20V20M9.300 14V20M14.700 14V20', 'M4 18H20M7 18V11Q7 4 12 4Q17 4 17 11V18M12 18V21', 'M3 8H21M3 12H21M6 12V20M18 12V20', `${ROUND}M9 12H9.100M15 12H15.100`,
  'M12 12V21M12 3Q7 3 7 7.500Q7 12 12 12Q17 12 17 7.500Q17 3 12 3', 'M2 20L12 4L22 20ZM12 11L8 20M12 11L16 20', `${ROUND}M12 4V20M4 12H20`,
] as const;

const pathOf = (sign: Sign) => PATHS[Number(sign.slice(1))];
/** Two signs that are one stand on top of each other, the first a little higher. */
export function signArt(sign: Sign): string {
  const [a, b] = sign.split(/[+*]/) as [Sign, Sign?];
  return `<svg class="mark" viewBox="0 0 24 24" aria-hidden="true">${b ? `<path transform="scale(0.78)" d="${pathOf(a)}"/><path class="over" transform="translate(5.300 5.300) scale(0.78)" d="${pathOf(b)}"/>` : `<path d="${pathOf(a)}"/>`}</svg>`;
}
export { shapeOf };

/** Whoever stands in the yard, on a ground of 48 by 56 with their feet at 52. `line` is drawn over the fill. */
const BODIES: Record<Body, { fill: string; line?: string; eye?: [number, number]; open?: string }> = {
  door: { fill: 'M8 52V16Q24 2 40 16V52Z', line: 'M24 9V52M16 12V52M32 12V52M35 33H37', open: 'M15 52V19Q26 10 36 18V52Z' },
  wind: { fill: '', line: 'M3 18H29Q38 18 38 11Q38 5 32 5Q27 5 27 10M3 29H38Q46 29 46 36Q46 42 40 42Q35 42 35 37M3 40H22Q29 40 29 46Q29 51 24 51' },
  fire: { fill: 'M24 52C11 52 7 42 13 31C15 36 18 36 19 32C16 22 24 15 25 5C31 15 41 24 39 37C38 47 33 52 24 52Z', line: 'M24 50C18 49 18 43 23 37C25 42 30 40 29 34C35 41 32 50 24 50' },
  tree: { fill: 'M21 52L22 35C10 38 3 27 11 20C7 11 15 3 24 5C34 2 42 11 37 20C45 27 38 38 26 35L27 52Z', line: 'M24 37V22M24 30L17 24M24 26L31 20' },
  bird: { fill: 'M4 31C10 24 20 22 28 25C30 18 38 17 41 22L48 25L41 28C40 38 32 43 22 41Z', line: 'M21 41V52M27 41V52M17 52H23M24 52H30M12 31Q20 37 29 31', eye: [37, 24] },
  cat: { fill: 'M12 52C10 40 15 34 21 32C17 27 17 19 19 13L23 18H31L35 13C38 20 37 28 32 32C38 36 39 44 37 52Z', line: 'M37 50C47 50 47 39 42 36M20 52V44M29 52V44', eye: [27, 24] },
  water: { fill: 'M1 40Q7 34 13 40T25 40T37 40T47 39V52H1Z', line: 'M4 46Q10 41 16 46T28 46T40 46' },
  moon: { fill: 'M24 7A19 19 0 1 0 24 45A19 19 0 1 0 24 7', line: 'M24 33Q19 33 17 31M31 15Q36 18 37 23', eye: [18, 24] },
};
const SCALE = [0.62, 1, 1.32];
/** Where three of them stand, each apart from the others, and how large each is. */
const CROWD = [[0, -27], [-12.5, 0], [12.5, 0]] as const;
const FEW = [0.4, 0.52, 0.62];
export const WIDTH = 392;
export const HEIGHT = 124;
const GROUND = 100;

/** Where the floor has given way under one of them, and whether there is any light in it. */
export function crackArt(at: number, wide: number, lit: boolean): string {
  const [x, r] = [28 + at * 48, wide * 15];
  const down = [[-1, 0], [-0.72, 7], [-0.8, 12], [-0.34, 16], [-0.4, 21], [0.05, 23], [0.3, 15], [0.62, 17], [0.7, 8], [1, 0]].map(([dx, dy]) => `${(Math.min(WIDTH - 2, Math.max(2, x + dx! * r))).toFixed(1)} ${101 + dy!}`);
  return `<path class="crack${lit ? ' lit' : ''}" d="M${down.join('L')}Z"/>`;
}

/** What somebody has just done, as strokes round them on the same ground as `BODIES`. */
const TRACES: Readonly<Record<Single, string>> = {
  come: 'M-9 47q3 -3 6 0M-4 52q3 -3 6 0M-14 52q3 -3 6 0', go: 'M46 47q3 -3 6 0M41 52q3 -3 6 0M51 52q3 -3 6 0', sleep: 'M-8 6H-1L-8 14H-1M-16 -5H-11L-16 1H-11',
  grow: 'M-1 14L-7 8M49 14L55 8M-3 32H-11M51 32H59M24 -5V-13', shrink: 'M-10 6L-3 13M58 6L51 13M-13 32H-4M61 32H52M-7 28L-3 32L-7 36M55 28L51 32L55 36',
  rise: 'M8 62V71M24 60V73M40 62V71', fall: 'M2 53L-6 48M10 56L4 62M46 53L54 48M38 56L44 62', sing: 'M42 10V-3L51 -6V6M42 10A3 2.500 0 1 1 41.900 9M51 6A3 2.500 0 1 1 50.900 5',
};
/** The so-manieth of what has just been done, over whoever did it. */
export function traceArt(d: Single, at: number, it: It, moon: boolean, nth: number): string {
  const y = Math.max(16, GROUND - 52 - (it.up ? (moon ? 46 : 40) : 0));
  return `<path class="trace t${nth}" transform="translate(${4 + at * 48} ${y})" d="${TRACES[d]}"/>`;
}
/** A slip of paper in the hands of whoever has been given something. */
export const heldArt = (at: number, { up }: It): string => `<path class="held" transform="translate(${30 + at * 48} ${up ? 42 : 82}) rotate(-9)" d="M0 0H15V11H0ZM3 4H12M3 7H9"/>`;
/** Whoever carves, with their elbows on the edge of the crack. */
export const carverArt = (at: number): string => `<g class="carver" transform="translate(${4 + at * 48} 62)"><path class="body" d="M6 40Q7 25 17 23H31Q41 25 42 40Z"/><path class="body" d="M24 4A9.500 10 0 1 0 24 24A9.500 10 0 1 0 24 4"/><path class="line" d="M14 11Q24 1 34 11M20 19Q24 21 28 19M3 40H15M33 40H45M45 40L52 22M49 20L55 24"/><circle class="eye" cx="20.500" cy="14" r="1.800"/><circle class="eye" cx="27.500" cy="14" r="1.800"/></g>`;

/** One of them, painted when it is awake, bare stone when it sleeps, and a hollow where it once was. */
export function bodyArt(w: Body, at: number, it: It, sign?: Sign): string {
  const { fill, line, eye, open } = BODIES[w];
  const x = 4 + at * 48;
  const state = it.n === 0 ? 'gone' : it.awake ? 'awake' : 'asleep';
  const one = (dx: number, dy: number, k: number) => {
    const foot = GROUND - 52 * k + dy;
    // However tall somebody is, their head stays in the picture.
    const y = Math.max(2 - (w === 'moon' ? 7 * k : 0), foot - (it.up ? (w === 'moon' ? 46 : 40) : 0));
    return `<g transform="translate(${(x + 24 - 24 * k + dx).toFixed(1)} ${y.toFixed(1)}) scale(${k})">
      ${fill && `<path class="body" d="${fill}"/>`}${open && it.awake ? `<path class="open" d="${open}"/>` : ''}
      ${line && !(open && it.awake) ? `<path class="line" d="${line}"/>` : ''}
      ${eye ? (it.awake ? `<circle class="eye" cx="${eye[0]}" cy="${eye[1]}" r="2.200"/>` : `<path class="line" d="M${eye[0] - 3} ${eye[1]}q3 3 6 0"/>`) : ''}</g>`;
  };
  return `<g class="${w} ${state}">${it.n === 2 ? CROWD.map(([dx, dy]) => one(dx, dy, FEW[it.big]!)).join('') : one(0, 0, SCALE[it.big]!)}
    ${sign ? `<g class="tag" transform="translate(${x + 16} 105) scale(0.660)"><path d="${PATHS[Number(sign.slice(1))]}"/></g>` : ''}</g>`;
}
