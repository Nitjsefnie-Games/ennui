import type { Guests } from './guests.ts';
import type { Shape } from './hall.ts';
import { figure } from './hands.ts';
import { BURNS, CHAIRS, FINISHED } from './works.ts';

/** The shadows that come and go on the wall behind the candle. All of it is drawn in thousandths of the wall's width, from the ground up. */
export interface Wall {
  g: CanvasRenderingContext2D;
  /** The left edge, the ground, and a thousandth. */
  left: number;
  floor: number;
  u: number;
  ink: string;
  /** Colour of a light down there, for so much of it. */
  light(much: number): string;
  /** How far whatever stands there leans for its height, and by how much it is taller than it was. */
  lean: number;
  rise: number;
  /** Seconds, slowed down for whoever wants nothing to move. */
  t: number;
}

/** Where they put it up, and how wide and tall it gets. */
export const AT = 675;
const WIDE = 50;
const TALL = 265;

const quad = ({ g, left, floor, u, lean, rise }: Wall, x0: number, x1: number, low: number, high: number) => {
  const at = (x: number, y: number): [number, number] => [left + x * u + lean * y * u * 0.5, floor - y * u * rise];
  g.beginPath();
  g.moveTo(...at(x0, low));
  g.lineTo(...at(x0, high));
  g.lineTo(...at(x1, high));
  g.lineTo(...at(x1, low));
  g.fill();
};
const line = ({ g, left, floor, u, lean, rise }: Wall, thick: number, ...points: [number, number][]) => {
  g.lineWidth = Math.max(1, thick * u);
  g.beginPath();
  for (const [x, y] of points) g.lineTo(left + x * u + lean * y * u * 0.5, floor - y * u * rise);
  g.stroke();
};
const dot = ({ g, left, floor, u, lean, rise }: Wall, x: number, y: number, r: number, flat = 1) => {
  g.beginPath();
  g.ellipse(left + x * u + lean * y * u * 0.5, floor - y * u * rise, r * u, r * u * flat, 0, 0, Math.PI * 2);
  g.fill();
};

/** What they are putting up, at this stage of it and so far grown (0 … 1). */
export function works(w: Wall, stage: number, grown: number) {
  if (stage === 0) return;
  const { g, t } = w;
  [g.fillStyle, g.strokeStyle, g.lineCap] = [w.ink, w.ink, 'round'];
  const tall = stage >= 3 ? 46 + (TALL - 46) * grown : 0;
  const [l, r] = [AT - WIDE / 2, AT + WIDE / 2];
  if (stage <= 2) {
    line(w, 5, [AT, 0], [AT, 74]);
    line(w, 1.5, [AT, 70], [AT + 58, 8]);
    if (stage === 2) for (const [x, y, s] of [[-34, 5, 12], [-14, 6, 14], [8, 5, 12], [-24, 17, 11], [-4, 19, 12], [-14, 30, 10]] as const) dot(w, AT + x, y, s, 0.75);
    return;
  }
  quad(w, l, r, 0, tall);
  dot(w, AT, tall, WIDE / 2, 0.16);
  if (stage >= 6) line(w, 4, [AT, tall], [AT + 1, tall + 20], [AT + 5, tall + 30]);
  if (stage === BURNS) {
    const beat = 1 + 0.12 * Math.sin(t * 7) + 0.08 * Math.sin(t * 11.3);
    for (const [much, r] of [[0.16, 62], [0.32, 30], [1, 9]] as const) {
      g.fillStyle = w.light(much);
      dot(w, AT + 4, tall + 42, r * beat, r < 20 ? 1.9 : 1);
    }
    return;
  }
  if (stage >= FINISHED) return;
  const ladder = (x: number, foot: number, high: number) => {
    line(w, 2.5, [foot, 0], [x, high]);
    line(w, 2.5, [foot + 12, 0], [x + 9, high]);
    for (let y = 9; y < high - 4; y += 13) { const k = y / high; line(w, 2, [foot + (x - foot) * k, y], [foot + 12 + (x - foot - 3) * k, y]); }
  };
  ladder(r - 2, r + 30, Math.min(tall + 8, 190));
  if (stage < 5) return;
  ladder(l - 10, l - 46, tall * 0.62);
  for (const y of [tall * 0.34, tall * 0.62]) line(w, 3.5, [l - 20, y], [r + 16, y]);
  line(w, 2.5, [l - 17, 0], [l - 17, tall * 0.72]);
  line(w, 2.5, [r + 13, 0], [r + 13, tall * 0.72]);
}

/** Where each of them is while they are at it, and how high up. `i` counts them from the left. */
export function busyAt(i: number, stage: number, grown: number, home: number, t: number): { x: number; y: number; sits?: true } {
  const strolls = { x: home + Math.sin(t * (0.25 + i * 0.05) + i * 2) * 26, y: 0 };
  if (stage === 0 || stage === BURNS) return strolls;
  if (stage >= FINISHED) {
    // They stand round it, and later they sit, three on the one side and four on the other.
    const [side, k] = i < 3 ? [-1, 3 - i] : [1, i - 2];
    return stage >= CHAIRS ? { x: AT + side * (22 + k * 34), y: 0, sits: true } : { x: AT + side * (20 + k * 27) + Math.sin(t * 0.3 + i) * 2, y: 0 };
  }
  const trip = (Math.sin(t * 0.42 + i) + 1) / 2;
  if (i === 4) return stage >= 3 ? { x: AT + 47 - 22 * trip, y: Math.min(120, 40 + 150 * grown) * trip } : { x: AT - 34, y: 0 };
  if (i === 5) return { x: AT + 62 + (stage < 3 ? 0 : 4), y: 0 };
  if (i === 3 && stage >= 2) return { x: AT - 40 - 130 * trip, y: 0 };
  return strolls;
}
export function chair(w: Wall, x: number) {
  w.g.strokeStyle = w.ink;
  line(w, 3, [x - 8, 0], [x - 8, 30]);
  line(w, 3, [x - 8, 12], [x + 8, 12], [x + 8, 0]);
}

const shape = ({ g, left, floor, u }: Wall, x: number, y: number, size: number, ...parts: (readonly (readonly [number, number])[])[]) => {
  g.beginPath();
  for (const points of parts) {
    points.forEach(([px, py], i) => g[i === 0 ? 'moveTo' : 'lineTo'](left + (x + px * size) * u, floor - (y + py * size) * u));
    g.closePath();
  }
  g.fill();
};
const FOX = [[0, 5], [3, 9], [2.5, 13], [5, 10.5], [7, 13.5], [7.5, 9.5], [12, 9], [22, 9.5], [27, 7], [34, 9], [41, 6], [34, 5], [26, 4.5], [25.5, 0], [24, 0], [23, 5], [12, 4.5], [11, 0], [9.5, 0], [9, 5.5], [5, 6]] as const;
/** So far below the ground whatever is nearer to the candle stands, and so throws a larger shadow. */
const NEAR = -34;
/** What an evening has left on a roof: cut out, and on a pole. Each of them turns as it likes, until a draught comes (`windy`) and all of them look the same way. */
export function vanes() {
  const turned = Array<number>(7).fill(0);
  return (g: CanvasRenderingContext2D, i: number, what: Shape, x: number, y: number, size: number, windy: boolean, t: number, dt: number, paint: string) => {
    const goal = windy ? 0 : Math.PI * (0.5 + 0.5 * Math.sin(t * 0.16 + i * 1.9));
    turned[i]! += (goal - turned[i]!) * Math.min(1, dt * (windy ? 7 : 1.2));
    const side = Math.cos(turned[i]!);
    const wide = Math.sign(side || 1) * Math.max(0.16, Math.abs(side)) * size * 0.01;
    [g.strokeStyle, g.fillStyle, g.lineWidth, g.lineCap] = [paint, paint, Math.max(1.2, size * 0.055), 'round'];
    g.beginPath();
    g.moveTo(x, y + size * 0.12);
    g.lineTo(x, y - size * 0.3);
    g.stroke();
    figure(g, what, 0, (px, py) => [x + (px - 50) * wide, y - size * 0.26 - Math.max(0, py) * size * 0.01], 'rgba(0,0,0,0)');
  };
}

/** The fox, on its way to the hens. */
export function fox(w: Wall, x: number) {
  const size = 4.4;
  const y = NEAR + Math.abs(Math.sin(w.t * 3)) * 3;
  w.g.fillStyle = w.ink;
  shape(w, x, y, size, FOX);
  w.g.fillStyle = w.light(0.9);
  dot({ ...w, lean: 0, rise: 1 }, x + 3.9 * size, y + 9.4 * size, 2.6);
}

/** A hand held up before a flame, for whoever wants to see a dog. */
const HEAD = [[0, 0], [2, 34], [-4, 52], [2, 62], [6, 84], [13, 66], [22, 64], [40, 56], [62, 50], [66, 44], [60, 39], [36, 38]] as const;
const JAW = [[36, 37], [58, 32], [57, 27], [34, 25], [30, 0], [0, 0], [6, 30]] as const;
export function dog(w: Wall, x: number, size: number) {
  w.g.fillStyle = w.ink;
  const open = Math.max(0, Math.sin(w.t * 6)) * 6;
  shape(w, x, NEAR, size, HEAD, JAW.map(([px, py], i) => [px, i === 1 || i === 2 ? py - open : py] as const));
}

/** A moth at so large a scale, with its wings in this position. */
export function moth(g: CanvasRenderingContext2D, x: number, y: number, size: number, t: number, paint: string) {
  const wing = 0.35 + 0.65 * Math.abs(Math.sin(t * 13));
  g.fillStyle = paint;
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(x, y - size * 0.25);
    g.quadraticCurveTo(x + side * size * wing, y - size * 0.95, x + side * size * wing, y - size * 0.1);
    g.quadraticCurveTo(x + side * size * 0.7 * wing, y + size * 0.65, x, y + size * 0.35);
    g.fill();
  }
  g.beginPath();
  g.ellipse(x, y, size * 0.1, size * 0.42, 0, 0, Math.PI * 2);
  g.fill();
}
/** Where a moth is just now, seen from the flame: across, up, and whether it is before it. */
export const flutter = (t: number): { x: number; y: number } => ({ x: Math.sin(t * 2.1) * 0.9 + Math.sin(t * 5.3) * 0.25, y: Math.sin(t * 3.1 + 1) * 0.45 + Math.sin(t * 7.7) * 0.12 });

/** What a hand shows the wall just now, or has shown it a few beats ago. */
export const shows = ({ was, since, ends }: Guests): '' | 'dog' | 'small' => (was !== 'fox' || since > 2 ? '' : ends.fox === 'dog' ? 'dog' : ends.fox === 'small' ? 'small' : '');

/** What throws a shadow beside whoever has nothing to do: the chair, with two legs more than it has, and the jug. The coat is one of the houses, on a hook. */
export const SHADES = { chair: [70, 130], jug: [300, 105], coat: [722, 90] } as const;
export function shades(w: Wall, much: number) {
  const { g } = w;
  g.save();
  g.globalAlpha = much;
  [g.fillStyle, g.strokeStyle, g.lineCap] = [w.ink, w.ink, 'round'];
  const [c, j] = [SHADES.chair[0], SHADES.jug[0] + 44];
  quad(w, c + 12, c + 116, 66, 80);
  for (const x of [17, 34, 54, 74, 94, 111]) line(w, x === 54 || x === 74 ? 12 : 7, [c + x, 3], [c + x, 68]);
  for (const x of [17, 40]) line(w, 7, [c + x, 78], [c + x - 7, 178]);
  for (const y of [112, 142, 172]) line(w, 7, [c + 13, y], [c + 36, y]);
  dot(w, j, 42, 42);
  quad(w, j - 19, j + 19, 60, 122);
  dot(w, j, 121, 25, 0.35);
  line(w, 8, [j + 17, 112], [j + 55, 92], [j + 40, 44]);
  // The hook, and the one button.
  const x = SHADES.coat[0] + SHADES.coat[1] / 2;
  line(w, 5, [x, 136], [x, 160], [x + 12, 168]);
  g.fillStyle = w.light(1);
  dot(w, x, 62, 7);
  g.restore();
}
