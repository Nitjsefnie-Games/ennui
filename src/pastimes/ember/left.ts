import type { Wall } from './shadows.ts';

/** What the nights that have been had have left on the wall and in the window. */

/** Seconds for which the light far away is out, and for which it is there after that: short, short, and long. */
const RHYTHM = [[0.7, 1.4], [0.7, 1.4], [2.6, 3.2]] as const;
const ROUND = RHYTHM.flat().reduce((a, b) => a + b, 0);
/** Whether it is there just now. */
export function knocks(t: number): boolean {
  let at = t % ROUND;
  for (const [out, lit] of RHYTHM) {
    if (at < out) return false;
    if (at < out + lit) return true;
    at -= out + lit;
  }
  return true;
}

/** A child that plays candle, and the smallest, who has to be you. Then a clock with thirteen hours, on the tallest of the houses. */
export function leaves(w: Wall, had: Readonly<Record<string, number>>) {
  const { g, left, floor, u } = w;
  const at = (x: number, y: number) => [left + x * u, floor - y * u] as const;
  const small = (x: number, tall: number, arms: number) => {
    g.fillStyle = g.strokeStyle = w.ink;
    g.beginPath();
    g.arc(...at(x, tall), 4.5 * u, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(...at(x, tall));
    g.lineTo(...at(x + 5, 0));
    g.lineTo(...at(x - 5, 0));
    g.fill();
    g.lineWidth = Math.max(1, 2.4 * u);
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(...at(x, tall * 0.6));
      g.lineTo(...at(x + side * 6, tall * 0.6 + arms));
      g.stroke();
    }
  };
  if (had['ember.four']) {
    small(52, 25, 19 + Math.sin(w.t * 1.7));
    small(72, 15, 4);
  }
  if (had['ember.thirteen']) {
    const [x, y] = at(497, 36);
    g.strokeStyle = w.light(0.75);
    g.lineWidth = Math.max(1, 1.6 * u);
    g.beginPath();
    g.arc(x, y, 15 * u, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = w.light(0.75);
    for (let i = 0; i < 13; i++) {
      const turn = (i / 13) * Math.PI * 2;
      g.fillRect(x + Math.sin(turn) * 11 * u - 0.5, y - Math.cos(turn) * 11 * u - 0.5, 1, 1);
    }
    // Whoever has a pan and a spoon, and looks at you.
    if (had['ember.thirteen'] > 1) {
      small(532, 27, 13);
      g.beginPath();
      g.arc(...at(541, 30), 5 * u, 0, Math.PI * 2);
      g.fill();
    }
  }
}
