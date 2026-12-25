import type { READ } from './hour.ts';
import { INK, isSharp, sharpen } from './strip.ts';

/** All that a card saw of one thing, on a line: tonight's above, and each evening of their book on a line of its own below it. A curtain comes in from either side, and to whatever is under it the card says no. */

export type Sense = (typeof READ)[number];
export type Op = 'under' | 'atLeast';

/** One time at which the card was asked. */
export interface Mark {
  /** On which evening: 0 is the first of the strips. */
  lane: number;
  v: number;
  /** It would do nothing then, or on the pages of others it did nothing. */
  no: boolean;
  /** Nothing could have been done then. */
  idle?: true;
  /** On an older evening of the player's own: with that on the card it would have said no then, and that is no proof of anything. */
  would?: boolean;
  /** It is the one that has been pressed. */
  lit?: boolean;
}
/** Somewhere that a curtain can hang, and which way of the card that is. '' is the card as it is. */
export interface Stop {
  x: number;
  key: string;
  /** What is in the way of hanging it there. */
  shut?: string | false;
}

/** Where the numbers of a sense lie between 0 and 1. What is counted has a place of its own for each number, with room between them for the hem. */
const COUNTED: Readonly<Partial<Record<Sense, number>>> = { force: 4, stale: 13 };
export const placeOf = (k: Sense, v: number): number => Math.min(1, COUNTED[k] ? (v + 0.5) / COUNTED[k] : v / 1000);
/** Where the hem is of a curtain that covers whatever is under this number, or whatever is not. */
export const hemOf = (k: Sense, v: number): number => (COUNTED[k] ? v / COUNTED[k] : v / 1000);

/** Marks that lie too close to be told apart make room for each other, in their order, between the two hems that they lie between: which side of a curtain they are on has to be seen. */
export function apart(all: readonly number[], from: number, to: number, wide: number): number[] {
  const gap = Math.min(wide, (to - from) / Math.max(1, all.length - 1));
  const order = all.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x);
  const at: number[] = [];
  let last = -Infinity;
  for (const { x, i } of order) last = at[i] = Math.max(from, x, last + gap);
  let next = to + gap;
  for (const { i } of order.reverse()) next = at[i] = Math.min(at[i]!, next - gap);
  return at;
}

/** The nearest place at which a curtain can hang. */
export const nearest = (stops: readonly Stop[], x: number): Stop | undefined => stops.reduce<Stop | undefined>((best, s) => (!best || Math.abs(s.x - x) < Math.abs(best.x - x) ? s : best), undefined);
/** Which of the two a finger takes hold of: the one whose hem is nearer. One that cannot hang anywhere is not there. */
export function taken(x: number, left: { hem: number; stops: readonly Stop[] }, right: { hem: number; stops: readonly Stop[] }): Op {
  if (left.stops.length === 0 || right.stops.length === 0) return left.stops.length > 0 ? 'atLeast' : 'under';
  return Math.abs(x - left.hem) <= Math.abs(x - right.hem) ? 'atLeast' : 'under';
}

/** So many pixels are left at both ends for a curtain that is drawn back. */
export const EDGE = 12;
/** What stands on a line in words, at the right of its place, where no mark comes. */
const WORDS: Readonly<Partial<Record<Sense, readonly string[]>>> = { force: ['none', 'sigh', 'gust', 'gale'] };

export function paintLine(canvas: HTMLCanvasElement, k: Sense, lanes: number, marks: readonly Mark[], hems: { left: number; right: number }, pale: boolean) {
  const [w, tall] = [canvas.clientWidth, canvas.clientHeight];
  if (!isSharp(canvas)) sharpen(canvas);
  const g = canvas.getContext('2d')!;
  const dense = canvas.width / Math.max(1, w);
  g.setTransform(dense, 0, 0, dense, 0, 0);
  const x = (p: number) => EDGE + p * (w - 2 * EDGE);
  g.fillStyle = INK.light;
  g.fillRect(0, 0, w, tall);
  // Every other tenth is a shade darker, so that a mark is found again on the line below.
  g.fillStyle = 'rgb(42 28 54 / 0.06)';
  const parts = COUNTED[k] ?? 10;
  for (let i = 1; i < parts; i += 2) g.fillRect(x(i / parts), 0, x((i + 1) / parts) - x(i / parts), tall);
  const words = WORDS[k];
  const [top, step] = [6.5, Math.min(8, (tall - 12) / Math.max(1, lanes - 1))];
  const y = (lane: number) => top + lane * step + (lane > 0 ? 1.5 : 0);
  g.fillStyle = 'rgb(42 28 54 / 0.3)';
  g.fillRect(EDGE, y(0) + step / 2 + 0.5, w - 2 * EDGE, 1);
  if (words) {
    g.font = '600 11px sans-serif';
    g.textAlign = 'right';
    g.fillStyle = '#45434e';
    words.forEach((word, i) => g.fillText(word, x((i + 1) / parts) - 3, tall - 3));
  }
  // The curtains, in folds.
  const curtain = (from: number, to: number, hem: number) => {
    g.fillStyle = 'rgb(75 58 156 / 0.26)';
    g.fillRect(from, 0, to - from, tall);
    g.fillStyle = 'rgb(75 58 156 / 0.2)';
    for (let f = Math.min(from, to); f < Math.max(from, to); f += 9) g.fillRect(f, 0, 3, tall);
    g.fillStyle = pale ? '#8b8496' : INK.passer;
    g.fillRect(hem - 1.5, 0, 3, tall);
    // Something to take hold of.
    g.beginPath();
    g.roundRect(hem - 7, tall / 2 - 11, 14, 22, 4);
    g.fill();
    g.strokeStyle = INK.paper;
    g.lineWidth = 1.5;
    g.beginPath();
    for (const side of [-1, 1]) { g.moveTo(hem + side * 2, tall / 2 - 4); g.lineTo(hem + side * 5, tall / 2); g.lineTo(hem + side * 2, tall / 2 + 4); }
    g.stroke();
  };
  curtain(0, hems.left <= 0 ? EDGE - 4 : x(hems.left), hems.left <= 0 ? EDGE - 4 : x(hems.left));
  curtain(hems.right >= 1 ? w - EDGE + 4 : x(hems.right), w, hems.right >= 1 ? w - EDGE + 4 : x(hems.right));
  // Several of one kind stand beside each other.
  const count = new Map<string, number>();
  const all = marks.map((m) => { const id = `${m.lane} ${m.v}`; const n = count.get(id) ?? 0; count.set(id, n + 1); return { ...m, n }; });
  const rings = all.map((m) => ({ ...m, r: m.idle ? 1.2 : m.lane === 0 ? 3.6 : 2.6, cx: x(placeOf(k, m.v)) }));
  // Among numbers every tenth is a place of its own, since a curtain hangs at a tenth.
  const tenthOf = (v: number) => Math.min(9, Math.floor(v / 100));
  if (!COUNTED[k]) for (let lane = 0; lane < lanes; lane++) for (let i = 0; i < 10; i++) {
    const some = rings.filter((m) => m.lane === lane && tenthOf(m.v) === i);
    const r = Math.max(0, ...some.map((m) => m.r));
    apart(some.map((m) => m.cx), x(i / 10) + r + 2, x((i + 1) / 10) - r - 1, 2 * r + 1.6).forEach((cx, j) => { some[j]!.cx = cx; });
  }
  for (const { lane, v, no, would, lit, n, r, cx: mid } of rings) {
    const many = count.get(`${lane} ${v}`)!;
    const [from, room] = [x(hemOf(k, v)) + 5, (w - 2 * EDGE) / parts - 10 - (words ? 24 : 0)];
    const cx = COUNTED[k] ? from + room / 2 + (n - (many - 1) / 2) * Math.min(8, room / Math.max(1, many - 1)) : mid;
    if (lit) { g.fillStyle = '#ffb83d'; g.beginPath(); g.arc(cx, y(lane), r + 3.4, 0, 7); g.fill(); }
    g.beginPath();
    g.arc(cx, y(lane), r, 0, 7);
    g.fillStyle = no ? INK.no : would ? INK.would : INK.paper;
    g.fill();
    g.strokeStyle = no ? INK.no : would ? INK.passer : INK.wick;
    g.lineWidth = lane === 0 ? 1.6 : 1.2;
    g.stroke();
  }
  if (pale) { g.fillStyle = 'rgb(219 227 207 / 0.62)'; g.fillRect(0, 0, w, tall); }
}
