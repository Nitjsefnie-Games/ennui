import type { Lived } from '../../core/types.ts';
import type { Moment } from './goes.ts';
import type { Spot } from './spot.ts';
import { burns, draughts, LONG, outs, PASSING, SPAN, STEP, type Effect, type Evening } from './hour.ts';

/** An evening as a strip of light: what burnt, who came, and what was asked for. */

/** A time at which a card was asked, what is written there, and whether the card that is being written says no to it. */
export interface Ring {
  at: number;
  say?: string;
  no: boolean;
  /** Nothing could have been done then, whatever is written on it. */
  idle?: true;
  /** As in `Mark`. */
  would?: boolean;
  /** It was done then although nobody had been asked. */
  odd?: true;
}

const seen = (night: Lived, key: string) => night.seen![`ember.${key}`]!;
const LAST = SPAN / STEP - 1;
export const lookAt = (t: number) => Math.max(0, Math.min(LAST, Math.floor(t / STEP)));
const dark = (night: Lived, t: number) => seen(night, 'lit')[lookAt(t)] === 'out';

export const INK = { night: '#241a2e', wick: '#2b2030', tallow: '#e3a93c', light: '#fdf3d6', hand: '#c8744f', draught: '#4d7f8f', no: '#b0302a', guest: '#1a5234', passer: '#4b3a9c', would: '#b9aee6', fox: '#b4541a', paper: '#fffaf0' };

/** Somebody who walks by, eight wide and fourteen high, with their feet at y. */
function figure(g: CanvasRenderingContext2D, x: number, y: number, sits = false) {
  g.beginPath();
  g.arc(x, y - 12, 2.4, 0, 7);
  g.fill();
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x, y - 10);
  g.lineTo(x, y - 5);
  if (sits) { g.lineTo(x + 4, y - 5); g.lineTo(x + 4, y); } else { g.lineTo(x - 3, y); g.moveTo(x, y - 5); g.lineTo(x + 3, y); }
  g.moveTo(x - 3, y - 6);
  g.lineTo(x, y - 9);
  g.lineTo(x + 3, y - 7);
  g.stroke();
}

/** Whoever comes, hanging from the upper edge, each in a shape of their own: a puff, a gust in two waves, a drop, a match. */
function caller(g: CanvasRenderingContext2D, what: string, x: number) {
  const shape = new Path2D();
  if (what === 'blow') for (const [dx, y, r] of [[-3, 6, 3], [1, 4.5, 3.5], [4, 7, 2.5]] as const) { shape.moveTo(x + dx + r, y); shape.arc(x + dx, y, r, 0, 7); }
  else if (what === 'tallow') { shape.moveTo(x, 0.5); shape.quadraticCurveTo(x + 7, 10, x, 11); shape.quadraticCurveTo(x - 7, 10, x, 0.5); }
  else if (what === 'gale') for (const y of [3, 8]) { shape.moveTo(x - 7, y); shape.bezierCurveTo(x - 2, y - 5, x + 2, y + 5, x + 7, y); }
  else { shape.moveTo(x - 4, 11); shape.lineTo(x + 2, 4); shape.moveTo(x + 5, 2.5); shape.arc(x + 3, 2.5, 2, 0, 7); }
  const drawn = what === 'gale' || what === 'matches';
  g.lineWidth = drawn ? 5 : 3;
  g.strokeStyle = INK.light;
  g.stroke(shape);
  g.lineWidth = 2;
  g.strokeStyle = g.fillStyle = INK.guest;
  if (drawn) g.stroke(shape);
  if (what !== 'gale') g.fill(shape);
}

const density = () => Math.min(devicePixelRatio || 1, 2);
const sizeOf = (canvas: HTMLCanvasElement): [number, number] => [Math.round(canvas.clientWidth * density()), Math.round(canvas.clientHeight * density())];
export function sharpen(canvas: HTMLCanvasElement) { [canvas.width, canvas.height] = sizeOf(canvas); }
/** Whether it was painted at the size it has: what is written under it can have changed that. */
export const isSharp = (canvas: HTMLCanvasElement): boolean => sizeOf(canvas).join() === [canvas.width, canvas.height].join();

/** Pixels from the lower edge to the numbers on the lowest line, from the upper edge to those on the highest, and between two lines. */
const LOW = 15;
const HIGH = 10;
const LINE = 12;
/** How large they are. */
const SIZE = 12;
/** From so many pixels on a strip has room for somebody and for numbers below them. */
const TALL = 24 + SIZE + LOW;
/** Pixels between two numbers on one line. */
const APART = 3;
/** Where each number is written, so that all of them can be read: over its own ring on the lowest line that is free there, and where none is, as little to the side as can be. They come from left to right. */
export function written(all: readonly { mid: number; half: number }[], width: number, lines: number): { mid: number; up: number }[] {
  const ends = Array.from({ length: lines }, () => -Infinity);
  const at = all.map(({ mid, half }) => {
    const want = Math.max(half + 1, Math.min(width - half - 1, mid));
    const from = ends.map((end) => Math.max(want, end + APART + half));
    const up = from.indexOf(Math.min(...from));
    ends[up] = from[up]! + half;
    return { mid: from[up]!, up };
  });
  // Whoever has been pushed over the edge pushes back.
  const starts = ends.map(() => width - 1 + APART);
  for (let i = at.length - 1; i >= 0; i--) {
    const [x, { half }] = [at[i]!, all[i]!];
    x.mid = Math.min(x.mid, starts[x.up]! - APART - half);
    starts[x.up] = x.mid - half;
  }
  return at;
}

/** The candle as it stands at that moment: burning, or with a thread of smoke, and with a hand on either side for as long as there is one. */
function candle(g: CanvasRenderingContext2D, x: number, top: number, foot: number, burns: boolean, hand: boolean) {
  g.lineWidth = 1.5;
  g.strokeStyle = INK.wick;
  g.fillStyle = INK.paper;
  g.fillRect(x - 5, top, 10, foot - top);
  g.strokeRect(x - 5, top, 10, foot - top);
  g.beginPath();
  g.moveTo(x, top);
  g.lineTo(x, top - 4);
  if (!burns) g.bezierCurveTo(x - 6, top - 9, x + 6, top - 12, x, top - 18);
  g.stroke();
  if (burns) {
    g.fillStyle = '#f08a24';
    g.beginPath();
    g.moveTo(x, top - 19);
    g.bezierCurveTo(x + 8, top - 9, x + 6, top - 2, x, top - 2);
    g.bezierCurveTo(x - 6, top - 2, x - 8, top - 9, x, top - 19);
    g.fill();
    g.stroke();
  }
  if (!hand) return;
  g.strokeStyle = INK.hand;
  g.lineWidth = 4;
  for (const side of [-1, 1]) { g.beginPath(); g.arc(x, top - 7, 13, side < 0 ? 2.3 : -0.8, side < 0 ? 3.9 : 0.8); g.stroke(); }
}

/** The fox, seen from the side with its nose to the right, or to the left where it is `turned`, twenty wide with its feet at y. */
function fox(g: CanvasRenderingContext2D, x: number, y: number, turned: boolean) {
  const is = new Path2D('M-9 0c-3-4 1-7 5-6 1-3 3-4 5-5l0-5 3 3 2 0 3 4-4 1c1 3 1 5 1 8z');
  g.save();
  g.translate(x, y);
  if (turned) g.scale(-1, 1);
  g.lineJoin = 'round';
  g.lineWidth = 4;
  g.strokeStyle = INK.light;
  g.stroke(is);
  g.fillStyle = INK.fox;
  g.fill(is);
  g.fillStyle = INK.night;
  g.fillRect(3.4, -11.6, 1.5, 1.5);
  g.restore();
}

/** `shown` is what a card does to an evening that would show it up. With `unread` there is only what one hears through a wall: the draughts, and who came. `goes` is where the candle stands on an evening that is going by, or that is being looked at, and `mist` hides what has not been yet. At `spot` the fox sits, and once it `looks` at something there is light on that. */
export function paint(canvas: HTMLCanvasElement, n: Lived, e: Evening, rings: readonly Ring[], cursor: number | undefined, own: boolean, { shown, unread, goes, mist, spot, looks }: { shown?: Effect | undefined; unread?: boolean | undefined; goes?: Moment | undefined; mist?: boolean; spot?: Spot | undefined; looks?: boolean } = {}) {
  const [w, tall] = [canvas.clientWidth, canvas.clientHeight];
  if (!isSharp(canvas)) sharpen(canvas);
  const g = canvas.getContext('2d')!;
  g.setTransform(density(), 0, 0, density(), 0, 0);
  const x = (t: number) => (t / SPAN) * w;
  const y = (v: number) => tall - 7 - (v / 1000) * (tall - 16);
  const one = x(STEP) + 0.5;
  g.fillStyle = INK.light;
  g.fillRect(0, 0, w, tall);
  if (unread) {
    g.fillStyle = '#d9cfb4';
    g.fillRect(0, 0, w, tall);
    g.fillStyle = 'rgb(42 28 54 / 0.12)';
    for (let i = -tall; i < w; i += 12) { g.beginPath(); g.moveTo(i, tall); g.lineTo(i + tall, 0); g.lineTo(i + tall + 4, 0); g.lineTo(i + 4, tall); g.fill(); }
  } else {
    // The tallow is what stands there, and the wick a line across it.
    g.fillStyle = INK.tallow;
    g.beginPath();
    g.moveTo(0, tall);
    seen(n, 'wax').forEach((v, i) => g.lineTo(x((i + 0.5) * STEP), y(v as number)));
    g.lineTo(w, tall);
    g.fill();
    g.fillStyle = INK.night;
    seen(n, 'lit').forEach((v, i) => { if (v === 'out') g.fillRect(x(i * STEP), 0, one, tall); });
    // Out, and lit again at once: too short to be seen as darkness, and it counts.
    for (const t of outs(n)) {
      g.fillRect(x(t) - 1, 0, 2, tall);
      g.beginPath();
      g.moveTo(x(t) - 4, tall);
      g.lineTo(x(t), tall - 6);
      g.lineTo(x(t) + 4, tall);
      g.fill();
    }
    g.strokeStyle = INK.wick;
    g.lineWidth = 1.5;
    let on = false;
    g.beginPath();
    seen(n, 'wick').forEach((v, i) => {
      if (seen(n, 'lit')[i] === 'out') { on = false; return; }
      if (on) g.lineTo(x((i + 0.5) * STEP), y(v as number));
      else g.moveTo(x((i + 0.5) * STEP), y(v as number));
      on = true;
    });
    g.stroke();
    g.fillStyle = INK.hand;
    seen(n, 'hand').forEach((v, i) => { if (v === 'up') g.fillRect(x(i * STEP), tall - 4, one, 4); });
    // For as long as there is no match in the house the upper edge is hatched.
    seen(n, 'lent').forEach((v, i) => {
      if (v !== 'lent') return;
      g.fillStyle = INK.light;
      g.fillRect(x(i * STEP), 0, one, 5);
      g.fillStyle = INK.guest;
      g.fillRect(x(i * STEP), 0, one / 2, 5);
    });
  }
  g.fillStyle = INK.draught;
  for (const d of draughts(n)) for (let k = 0; k < d.force; k++) g.fillRect(x(d.at) - 1 - k * 3, 0, 2, 7);
  for (const { what, at: t } of e.sent) {
    g.fillStyle = INK.guest;
    for (let y0 = 12; y0 < tall; y0 += 5) g.fillRect(x(t) - 0.5, y0, 1, 3);
    caller(g, what, Math.max(8, Math.min(w - 8, x(t))));
  }

  // Whoever passes, and what they see of it.
  const { kind, at, to } = e.goal;
  const pass = (from: number, until: number, sits = false) => {
    const lit = burns(n, from, until);
    g.globalAlpha = own ? 1 : 0.45;
    g.strokeStyle = g.fillStyle = dark(n, (from + until) / 2) ? INK.paper : INK.passer;
    g.lineWidth = 1.5;
    g.setLineDash(lit ? [3, 2] : []);
    g.strokeRect(x(from), 1, x(until - from), tall - 2);
    g.setLineDash([]);
    // On a low strip they would stand on the numbers, and the frame says when they come.
    if (tall >= TALL || !rings.some((d) => d.say)) figure(g, x((from + until) / 2), Math.min(tall - 6, 24), sits);
    g.globalAlpha = 1;
  };
  if (kind === 'seen' || kind === 'burn') pass(at, to);
  if (kind === 'stay') pass(at, to, true);
  if (kind === 'two') { pass(at, at + PASSING); pass(to, to + PASSING); }

  // What they would find. Nothing else on a strip has a red frame.
  if (shown) {
    g.strokeStyle = g.fillStyle = INK.no;
    g.lineWidth = 3;
    const frame = (from: number, until: number) => {
      const [a, b] = [Math.max(1.5, x(from) - 2), Math.min(w - 1.5, x(until) + 2)];
      g.strokeRect(a, 1.5, b - a, tall - 3);
    };
    for (const [a, b] of shown.spans) if (b - a >= LONG * STEP) frame(a, b);
    for (const t of shown.outs) if (!shown.spans.some(([a, b]) => t >= a - STEP && t <= b)) frame(t - 12, t + 12);
  }

  for (const d of unread ? [] : rings) {
    g.beginPath();
    if (d.odd) {
      g.moveTo(x(d.at), tall - 14);
      g.lineTo(x(d.at) + 4.5, tall - 5.5);
      g.lineTo(x(d.at) - 4.5, tall - 5.5);
      g.closePath();
    } else g.arc(x(d.at), tall - 9, d.idle ? 1.5 : 3.5, 0, 7);
    g.fillStyle = d.no ? INK.no : d.would ? INK.would : INK.paper;
    g.fill();
    g.strokeStyle = d.no ? INK.no : d.would ? INK.passer : INK.wick;
    g.lineWidth = 1.5;
    g.stroke();
  }
  // What the card that is being written asks, at each ring. Where two would touch, the later one steps up, and a thin line leads down to its ring.
  g.font = `700 ${SIZE}px sans-serif`;
  g.textAlign = 'center';
  const said = unread ? [] : rings.filter((d) => d.say && !d.idle);
  const spots = written(said.map((d) => ({ mid: x(d.at), half: g.measureText(d.say!).width / 2 })), w, 1 + Math.max(0, Math.floor((tall - LOW - HIGH) / LINE)));
  g.lineWidth = 1;
  spots.forEach(({ mid, up }, i) => {
    if (up === 0 && Math.abs(mid - x(said[i]!.at)) < 6) return;
    g.strokeStyle = dark(n, said[i]!.at) ? INK.paper : INK.wick;
    g.globalAlpha = 0.5;
    g.beginPath();
    g.moveTo(x(said[i]!.at), tall - 13);
    g.lineTo(mid, tall - LOW - up * LINE + 1);
    g.stroke();
    g.globalAlpha = 1;
  });
  // Each on a ground of its own, or the wick and whatever hangs there would go through it.
  spots.forEach(({ mid, up }, i) => {
    const wide = g.measureText(said[i]!.say!).width + 2;
    g.fillStyle = dark(n, said[i]!.at) ? INK.night : INK.light;
    g.fillRect(mid - wide / 2, tall - LOW - up * LINE - SIZE + 2, wide, SIZE - 1);
  });
  spots.forEach(({ mid, up }, i) => {
    const { at: t, say, no } = said[i]!;
    const y0 = tall - LOW - up * LINE;
    g.fillStyle = dark(n, t) ? INK.paper : no ? INK.no : INK.wick;
    g.fillText(say!, mid, y0);
  });
  if (spot) {
    const mid = Math.max(10, Math.min(w - 10, x(spot.at)));
    const v = (key: string) => y(seen(n, key)[lookAt(spot.at - STEP)] as number);
    if (looks && spot.on !== 'when') {
      g.strokeStyle = INK.fox;
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(mid, Math.max(8, Math.min(tall - 8, { wick: v('wick'), wax: v('wax'), stale: tall - 8, force: 8 }[spot.on])), 7, 0, 7);
      g.stroke();
    }
    // It has its nose at that minute, and what is to be seen there stays in sight.
    const turned = mid < 30;
    fox(g, mid + (turned ? 17 : -17), tall - 5, turned);
  }
  if (cursor !== undefined) {
    g.fillStyle = 'rgb(36 26 46 / 0.6)';
    g.fillRect(x(cursor) - 1, 0, 2, tall);
  }
  if (goes) {
    const [mid, i] = [Math.max(16, Math.min(w - 16, x(goes.t))), lookAt(goes.t + (goes.done ? STEP : -STEP))];
    g.fillStyle = 'rgb(253 243 214 / 0.86)';
    if (mist) g.fillRect(x(goes.t), 0, w - x(goes.t), tall);
    candle(g, mid, Math.max(21, y(seen(n, 'wax')[i] as number)), tall, seen(n, 'lit')[i] !== 'out' && (goes.done || !outs(n).some((t) => t <= goes.t && t > goes.t - 2 * STEP)), seen(n, 'hand')[i] === 'up');
  }
}
