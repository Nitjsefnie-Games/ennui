import type { Keep } from './fight.ts';
import type { Banner, Thing } from './words.ts';

const NS = 'http://www.w3.org/2000/svg';
export function svg(tag: string, props: Record<string, string | number> = {}, ...children: Element[]): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props)) el.setAttribute(k, String(v));
  el.append(...children);
  return el;
}
const path = (d: string, cls = '') => svg('path', { d, class: cls });

/** Wool, one colour for each seat. */
export const WOOL = ['#b4472e', '#2f6f73', '#c08a2b', '#5d7a3a', '#7d4a78', '#8a7a5c'] as const;

/** There are more seats than colours, once somebody has stayed. */
export const wool = (seat: number): string => WOOL[seat % WOOL.length]!;

/** What tells one temper from another at a glance, over a head at 22, 14. */
const HAT: Record<string, string> = {
  looks: 'M15 12c0-9 14-9 14 0l5-7-7-5H17l-6 5z', stubborn: 'M13 13V4h18v9z', afraid: 'M12 19C9 2 35 2 32 19l-3-6H15z', restless: 'M13 12l18-4 7-6-12 1c-8 0-12 3-13 9z',
  gentle: 'M12 20c-1-20 21-20 20 0l-3-8H15z', thrifty: 'M9 12h26l-6-3c-2-6-12-6-14 0z', hungry: 'M13 12c-3-10 21-10 18 0z', why: 'M13 12h18L28-1c-2-3-7-1-6 2z',
  sings: 'M14 11c1-6 13-7 16-1l7-9-15 1c-5 1-8 4-8 9z', counts: 'M13 11h18V9h-3V1H16v8h-3z', tells: 'M8 12h28v-2h-7c0-6-14-6-14 0H8z', goat: '', aunt: 'M12 12c-2-8 4-10 10-10s12 2 10 10l-3-4H15zM18 2c0-5 8-5 8 0z',
};
const EMBLEM: Record<Banner, string> = {
  onion: 'M0-7c1 3 6 5 6 9 0 4-3 6-6 6s-6-2-6-6c0-4 5-6 6-9z', boot: 'M-4-7h5v8c3 1 6 2 6 6H-4z', ladle: 'M-1.500-8h3v9a4.500 4 0 1 1-3 0z',
  goose: 'M-7 3c3 5 11 5 13-1l-4-1V-6l4-1-4-2c-3 0-3 2-3 4l1 5z', pillow: 'M-7-5c5 2 9 2 14 0-2 4-2 7 0 11-5-2-9-2-14 0 2-4 2-7 0-11z',
  match: 'M-1.200 9V0h2.400v9zM0-9c4 4 4 9 0 9s-4-5 0-9z',
  both: 'M-7 9V-8l7 3-5.600 3V9zM7 9V-3l-7 3 5.600 3V9z',
  spectacles: 'M-8 0a3.600 3.600 0 0 1 6.700-1.600h2.600A3.600 3.600 0 1 1 .900 0h-1.800A3.600 3.600 0 0 1-8 0zM-6.400 0a2 2 0 0 0 4 0 2 2 0 0 0-4 0zM2.400 0a2 2 0 0 0 4 0 2 2 0 0 0-4 0z',
  light: 'M0-8c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8z',
};

/** What somebody would like. */
export const cloud = (): SVGElement => svg('svg', { viewBox: '0 0 24 18', class: 'cloud', 'aria-hidden': 'true' }, path('M6 12a4 4 0 0 1 1-8 5.500 5.500 0 0 1 10-1 4.500 4.500 0 0 1 1 9zM6.500 13.500a1.500 1.500 0 1 0 .01 0zM3 16a.900.900 0 1 0 .01 0z'));

export function person(trait: string, wool: string): SVGElement {
  if (trait === 'goat') return svg('svg', { viewBox: '0 0 44 60', class: 'body' }, path('M6 36c4-4 14-4 22-3l4-9 1-9 3 6 4 1 4 6-2 3-5 1-3 9 1 19h-3l-3-14H15l-2 14h-3l-1-14c-3-3-5-7-3-10z', 'wool'));
  const el = svg('svg', { viewBox: '0 0 44 60', class: 'body', style: `--wool:${wool}` },
    path('M17 46l-2 13h5l2-11 2 11h5l-2-13z', 'legs'), path('M13 25c4-4 14-4 18 0l4 24H9z', 'wool'), path('M11 38h22', 'belt'),
    path('M14 27C8 30 6 35 7 40M30 27c6 3 8 8 7 13', 'arms rest'), path('M14 28C10 22 10 14 12 8M30 28c4-6 4-14 2-20', 'arms out'),
    path('M22 7a7.500 8 0 1 0 .01 0z', 'face'), path(HAT[trait] ?? '', 'hat'));
  return el;
}

export function stranger(banner: Banner, carries: readonly Thing[]): SVGElement {
  const el = svg('svg', { viewBox: '0 0 44 60', class: 'body' },
    path('M17 46l-2 13h5l2-11 2 11h5l-2-13z', 'legs'), path('M12 27c4-5 16-5 20 0l4 23H8z', 'wool'),
    path('M14 28C8 31 7 36 8 41M30 28c6 3 7 8 6 13', 'arms rest'), path('M14 34c-5 6-5 12-3 17M30 34c5 6 5 12 3 17', 'arms out'),
    path('M22 1c-9 3-12 12-11 23 6 5 16 5 22 0C34 13 31 4 22 1z', 'hood'), path('M16 14c2-4 10-4 12 0 0 8-12 8-12 0z', 'face'),
    svg('g', { transform: 'translate(22 38)' }, path(EMBLEM[banner], 'emblem')));
  if (banner === 'spectacles') el.append(path('M14.500 16a3.200 3.200 0 1 0 6.400 0 3.200 3.200 0 1 0-6.400 0zM23.100 16a3.200 3.200 0 1 0 6.400 0 3.200 3.200 0 1 0-6.400 0zM20.900 15.500h2.200', 'specs'));
  if (carries.includes('shoes')) el.append(path('M13 55h8v5h-10zM24 55h8l2 5h-10z', 'loot'));
  if (carries.includes('soup')) el.append(path('M33 40h10c0 8-10 8-10 0zM35 37c0-3 2-3 2-6M39 37c0-3 2-3 2-6', 'loot'));
  if (carries.includes('door')) el.append(path('M0 28h9v26H0zM6 40h1.500v3H6z', 'loot'));
  return el;
}
/** What two bands have left, in a cell of 44 by 60, each path in a colour of its own. The shoelace is five cells wide, and of that a button shows the bow. */
const LEFT: Readonly<Record<Keep, readonly (readonly [cls: string, d: string])[]>> = {
  plant: [['leather', 'M13 28h15v17c8 1 13 4 13 11H13z'], ['skin', 'M21 12c1 4 9 6 9 11 0 5-4 7-9 7s-9-2-9-7c0-5 8-7 9-11z'], ['leaf', 'M20 13C18 8 13 7 11 2c6 1 9 4 10 10 0-5 2-9 7-11-1 6-4 8-6 12z']],
  soup: [['iron', 'M6 30h32c1 14-4 25-16 25S5 44 6 30z'], ['broth', 'M6 30c0-7 32-7 32 0s-32 7-32 0z'], ['steam', 'M15 21c-4-5 4-7 0-13M23 19c-4-5 4-7 0-13M31 21c-4-5 4-7 0-13']],
  roast: [['iron', 'M3 47h38l-5 8H8z'], ['crust', 'M8 46c-3-12 6-20 16-19 9 1 13 9 12 19z'], ['bone', 'M33 34l6-7c-1-3 3-5 4-2 3 0 2 4-1 4l-6 8z'], ['skin', 'M10 47c0-5 7-5 7 0zM18 47c0-5 7-5 7 0z']],
  doll: [['linen', 'M9 26c5 3 21 3 26 0-3 9-3 21 0 29-6-3-20-3-26 0 3-8 3-20 0-29z'], ['skin', 'M22 3c1 4 9 6 9 12 0 6-4 9-9 9s-9-3-9-9c0-6 8-8 9-12z'], ['seam', 'M18 15h.1M26 15h.1M19 20c2 1 4 1 6 0']],
  bell: [['post', 'M4 57V5h29'], ['leather', 'M25 9h14l2 21c5 0 6 4 5 8H23z'], ['iron', 'M32 38h2v8a4 3.5 0 1 1-2 0z']],
  laces: [['lace', 'M3 45c20-12 32 10 54-1s28 9 48 0c4-14 16-14 14-3-1 8-12 6-10-1 5-12 18-6 13 3 24 9 40-7 58 1s22 0 37-3']],
  mat: [['mat', 'M1 34h42l1 20H0z'], ['seam', 'M6 40h6M15 40h5M23 40h6M32 40h6M8 47h9M21 47h15']],
  round: [['iron', 'M3 47c0-7 38-7 38 0s-38 7-38 0z'], ['post', 'M22 47V20'], ['crust', 'M9 14c5 6 14 7 19 1V5l6-1-6-4c-5 0-5 3-5 6v4c-4 2-9 3-14 4z'], ['seam', 'M8 47V31M36 47V31M4 31h36']],
  lamp: [['linen', 'M4 43c6 3 30 3 36 0-3 4-3 8 0 12-6-3-30-3-36 0 3-4 3-8 0-12z'], ['iron', 'M12 34h20c0 12-20 12-20 0zM31 34l11-9 1 2-10 10z'], ['glow', 'M22 17c5 6 7 9 7 12a7 6 0 0 1-14 0c0-3 2-6 7-12z']],
  bed: [['post', 'M2 22v34M42 30v26M2 47h40'], ['linen', 'M4 38c10-6 28-6 38 0v9H4z'], ['skin', 'M4 30c4-4 12-4 14 1 0 5-14 6-14 2z'], ['seam', 'M28 24l3-5M34 27l5-3M23 21l-1-5']],
};
export const keepsake = (what: Keep, small = false): SVGElement => svg('svg', { viewBox: what !== 'laces' ? '0 0 44 60' : small ? '70 10 86 60' : '0 0 220 60', class: `what-stands is-${what}`, 'aria-hidden': 'true' }, ...LEFT[what].map(([cls, d]) => path(d, cls)));
/** One who stands as one of ours does: in the same wool, with nothing to be seen under the hat. */
export function double(seat: number, carries: readonly Thing[]): SVGElement {
  const el = stranger('match', carries);
  el.style.setProperty('--wool', WOOL[seat % WOOL.length]!);
  el.classList.add('double');
  return el;
}
export const emblem = (banner: Banner): SVGElement => svg('svg', { viewBox: '-9 -10 18 20', class: 'flag' }, path(EMBLEM[banner], 'emblem'));

/** How somebody stood on a night, small enough for a button. */
export function sampler(cells: readonly { x: number; y: number; seat: number }[]): SVGElement {
  return svg('svg', { viewBox: '0 0 30 18', class: 'sampler' }, path('M15 13l2 4h-4z', 'wick'),
    ...cells.map(({ x, y, seat }) => svg('rect', { x: x * 6 + 1, y: (y - 3) * 6 + 1, width: 4, height: 4, fill: wool(seat) })));
}

/** Somebody who lies there, and the candle at the end of it all, small enough for the thread. */
export const fallen = (colour: string): SVGElement => svg('svg', { viewBox: '0 0 18 9' }, svg('path', { d: 'M6 2.500h9.500l2 5.500H6z', fill: colour }), svg('circle', { cx: 3.500, cy: 5, r: 3, fill: colour }));
export const snuffer = (lit: boolean): SVGElement => svg('svg', { viewBox: '0 0 12 20' }, path(lit ? 'M6 0c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8z' : 'M6 10c-3-3 3-4 0-7M6 3c-1-1-.500-2 .500-3', lit ? 'flame' : 'smoke'), path('M3 12h6v7H3z', 'wax'));
