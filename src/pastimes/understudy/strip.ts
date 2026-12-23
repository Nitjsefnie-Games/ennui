import type { Lived } from '../../core/types.ts';
import { burns, outs, PASSING, SPAN, STEP, type Evening } from './hour.ts';

/** An evening as a strip of light: what burnt, who came, and what was asked for. */

/** A time at which a card was asked, what is written there, and whether the card that is being written says no to it. */
export interface Ring {
  at: number;
  say?: string;
  no: boolean;
}

const seen = (night: Lived, key: string) => night.seen![`ember.${key}`]!;
const LAST = SPAN / STEP - 1;
export const lookAt = (t: number) => Math.max(0, Math.min(LAST, Math.floor(t / STEP)));
const dark = (night: Lived, t: number) => seen(night, 'lit')[lookAt(t)] === 'out';

/** When draughts set out and arrive. A slow one is heard at the door. */
export function draughts(night: Lived) {
  const heard = night.heard!.map((x) => ({ key: x.key, at: x.at - night.from, force: x.saw.force as number }));
  return heard.filter((x) => x.key === 'draught').map(({ at, force }) => {
    const slow = heard.some((x) => x.key === 'door' && x.at > at && x.at <= at + 70);
    return { at: at + (slow ? 70 : 30), force };
  });
}

const INK = { night: '#241a2e', wick: '#2b2030', tallow: '#e3a93c', light: '#fdf3d6', hand: '#c8744f', draught: '#4d7f8f', guest: '#b0302a', passer: '#4b3a9c', paper: '#fffaf0' };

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

const density = () => Math.min(devicePixelRatio || 1, 2);
const sizeOf = (canvas: HTMLCanvasElement): [number, number] => [Math.round(canvas.clientWidth * density()), Math.round(canvas.clientHeight * density())];
/** Whether it was painted at the size it has: what is written under it can have changed that. */
export const isSharp = (canvas: HTMLCanvasElement): boolean => sizeOf(canvas).join() === [canvas.width, canvas.height].join();

export function paint(canvas: HTMLCanvasElement, n: Lived, e: Evening, rings: readonly Ring[], cursor: number | undefined, own: boolean) {
  const [w, tall] = [canvas.clientWidth, canvas.clientHeight];
  if (!isSharp(canvas)) [canvas.width, canvas.height] = sizeOf(canvas);
  const g = canvas.getContext('2d')!;
  g.setTransform(density(), 0, 0, density(), 0, 0);
  const x = (t: number) => (t / SPAN) * w;
  const y = (v: number) => tall - 7 - (v / 1000) * (tall - 16);
  const one = x(STEP) + 0.5;
  g.fillStyle = INK.light;
  g.fillRect(0, 0, w, tall);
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
  g.fillStyle = INK.guest;
  seen(n, 'lent').forEach((v, i) => { if (v === 'lent') g.fillRect(x(i * STEP), 0, one, 3); });
  g.fillStyle = INK.draught;
  for (const d of draughts(n)) for (let k = 0; k < d.force; k++) g.fillRect(x(d.at) - 1 - k * 3, 0, 2, 7);
  g.fillStyle = INK.guest;
  for (const { at: t } of e.sent) { g.beginPath(); g.moveTo(x(t) - 5, 0); g.lineTo(x(t) + 5, 0); g.lineTo(x(t), 9); g.fill(); g.fillRect(x(t) - 0.5, 0, 1, tall); }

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
    figure(g, x((from + until) / 2), Math.min(tall - 6, 24), sits);
    g.globalAlpha = 1;
  };
  if (kind === 'seen') pass(at, to);
  if (kind === 'stay') pass(at, to, true);
  if (kind === 'two') { pass(at, at + PASSING); pass(to, to + PASSING); }

  for (const d of rings) {
    g.beginPath();
    g.arc(x(d.at), tall - 9, 3.5, 0, 7);
    g.fillStyle = d.no ? INK.guest : INK.paper;
    g.fill();
    g.strokeStyle = INK.guest;
    g.lineWidth = 1.5;
    g.stroke();
  }
  // What the card that is being written asks, at each ring. Where two would touch, the later one steps up.
  g.font = '700 10px sans-serif';
  g.textAlign = 'center';
  const ends = [-Infinity, -Infinity, -Infinity];
  for (const { at: t, say, no } of rings) {
    if (!say) continue;
    const half = g.measureText(say).width / 2;
    const mid = Math.max(half + 1, Math.min(w - half - 1, x(t)));
    const up = Math.max(0, ends.findIndex((end) => mid - half >= end + 2));
    ends[up] = mid + half;
    const y0 = Math.max(9, tall - 15 - up * 10);
    g.lineWidth = 3;
    g.strokeStyle = dark(n, t) ? INK.night : INK.light;
    g.strokeText(say, mid, y0);
    g.fillStyle = dark(n, t) ? INK.paper : no ? INK.guest : INK.wick;
    g.fillText(say, mid, y0);
  }
  if (cursor !== undefined) {
    g.fillStyle = 'rgb(36 26 46 / 0.6)';
    g.fillRect(x(cursor) - 1, 0, 2, tall);
  }
}
