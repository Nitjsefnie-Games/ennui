/** Chalk drawings. Lines only, in a box of 24 by 24. */
const GOOSE = 'M4 15c1 4 5 5 9 5 4 0 7-3 7-7-2 2-5 2-8 1-2 0-3-2-3-4V6a2.5 2.5 0 0 0-5 0l-2 1 2 1c1 2 0 5 0 7zM11 20v3M14 20v3';
const THING: Readonly<Record<string, string>> = {
  goose: GOOSE,
  duck: 'M3 14c1 4 4 5 8 5s8-2 9-7c-3 2-6 1-8 0-1-1-1-2-1-3a3 3 0 0 0-6 0l-3 1 3 1c1 1-2 2-2 3z',
  hen: 'M6 9l-2 1 2 1c0 5 3 8 7 8s6-3 7-9c-3 0-5 2-7 2-1-1-1-2-2-3a3 3 0 0 0-5 0zM7 6l1-2 1 2 2-1-1 3M12 19v3M15 19v3',
  egg: 'M12 4c4 0 6 6 6 9a6 6 0 0 1-12 0c0-3 2-9 6-9z',
  pie: 'M3 12h18l-3 7H6zM4 12c1-4 4-6 8-6s7 2 8 6M9 9l1-2M14 9l-1-2',
  cake: 'M4 20v-8h16v8zM4 15c2 2 3 0 4 0s2 2 4 0 3 0 4 0 2 2 4 0M12 12V8M12 5v1',
  cheese: 'M3 14l17-7v12H3zM8 16h1M14 13h1M16 16h1',
  soup: 'M3 12h18c0 5-4 8-9 8s-9-3-9-8zM9 8c-1-2 1-2 0-4M14 8c-1-2 1-2 0-4',
  bell: 'M5 18c2-2 2-5 2-8a5 5 0 0 1 10 0c0 3 0 6 2 8zM11 20h2M12 5V3',
  pan: 'M3 10h12c0 5-2 8-6 8s-6-3-6-8zM15 11l7-3',
  door: 'M6 22V3h12v19M15 13v1',
  cradle: 'M3 9h18l-2 8H5zM4 20c5 3 11 3 16 0',
  chair: 'M7 3v19M7 13h10v9M7 5h2M7 9h2',
  bed: 'M2 20V8M2 17h20v3M2 13h20v4M5 13v-3h5v3',
  bench: 'M2 12h20M5 12v7M19 12v7M2 9h20',
  stone: 'M4 19c-2-5 2-10 8-10s10 5 8 10z',
  letter: 'M3 6h18v12H3zM3 6l9 7 9-7',
  diary: 'M5 3h13v18H5zM8 3v18M11 8h4M11 11h4',
  well: 'M5 13h14v8H5zM7 13V6M17 13V6M4 7l8-4 8 4M12 6v5',
  trough: 'M2 11h20l-3 7H5zM6 18v3M18 18v3',
  river: 'M2 8c4-3 6 3 10 0s6 3 10 0M2 13c4-3 6 3 10 0s6 3 10 0M2 18c4-3 6 3 10 0s6 3 10 0',
  ladder: 'M8 2v20M16 2v20M8 6h8M8 11h8M8 16h8',
  candle: 'M9 11h6v9H9zM6 20h12M12 11V9M12 2c3 3 2 6 0 6s-3-3 0-6z',
  window: 'M4 4h16v16H4zM12 4v16M4 12h16',
  keyhole: 'M12 5a4 4 0 0 1 2 7l2 7H8l2-7a4 4 0 0 1 2-7z',
  curtain: 'M3 4h18M5 4c2 6 0 11 0 16M10 4c1 6-1 11 0 16M14 4c-1 6 1 11 0 16M19 4c-2 6 0 11 0 16',
  fence: 'M5 21V7l2-2 2 2v14M15 21V7l2-2 2 2v14M2 11h20M2 16h20',
  hedge: 'M2 20V10c1-4 5-3 5-1 1-4 6-4 6 0 1-4 5-3 5 0 2-2 4 0 4 2v9z',
  gate: 'M3 21V6M21 21V6M3 9h18M3 18h18M3 18l18-9',
  secret: 'M4 4h16v11h-8l-4 5v-5H4zM8 9h1M12 9h1M16 9h1',
  word: 'M3 17c3-9 4-9 5 0 1-4 3-4 4 0 2-6 4-6 4 0h5',
  turnip: 'M5 13c0-4 3-5 7-5s7 1 7 5-4 6-7 9c-3-3-7-5-7-9zM12 8c-2-3-4-3-6-3M12 8c0-3 1-5 3-6M12 8c2-2 4-2 6-2',
};
const HEADS = ['M8 5a4 4 0 1 1 0 .1M6 6c2-7 11-7 13-2l3 1M9 8c2 2 4 2 6 0', 'M8 5a4 4 0 1 1 0 .1M9 7l3 5 3-5', 'M8 5a4 4 0 1 1 0 .1', 'M8 5a4 4 0 1 1 0 .1M7 3h10M9 3V0h6v3', 'M8 5a4 4 0 1 1 0 .1M8 4c-3 1-3 5-3 7M16 4c3 1 3 5 3 7', 'M8 5a4 4 0 1 1 0 .1M9 2l1-2 2 1 2-1 1 2', 'M8 5a4 4 0 1 1 0 .1M7 5c0-7 10-7 10 0z'];
const PERSON = 'M12 9v10M12 19l-4 9M12 19l4 9';
const ARMS = { up: 'M12 12l-6-5M12 12l7 1', down: 'M12 12l-4 6M12 12l4 6', out: 'M12 12l-5 3M12 12l7 0' };
const GOAT = 'M5 28V18M9 28v-9M16 28v-9M19 28V17M4 17c3-3 10-2 15-1l2-5 3-1-2-4-4 1-3 7M20 6c-1-3-3-3-4-2M22 11v3M4 17l-2-3';

function drawing(d: string, box: string, cls: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', box);
  svg.setAttribute('class', cls);
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}
export const thing = (key: string) => drawing(THING[key] ?? THING.word!, '0 0 24 24', 'thing');
/** Somebody, told apart by what is on their head. */
export function person(n: number, self: string | undefined, arms: keyof typeof ARMS, by?: string): SVGSVGElement {
  if (self === 'goat') return drawing(GOAT, '0 0 26 30', 'body');
  const one = `${HEADS[n % HEADS.length]}${PERSON}${ARMS[arms]}`;
  // Whoever does not do it alone, or not awake, is drawn like that.
  if (by === 'asleep') return drawing('M3 23h32M3 27V17M35 27V20M4 20a4 4 0 1 1 8 0M12 21c8-5 16-3 22 0M17 12h4l-4 4h4M24 5h6l-6 6h6', '0 1 38 28', 'body');
  if (by === 'two') return drawing(`${one}M26 6a4 4 0 1 1 0 .1M30 10v9M30 19l-4 9M30 19l4 9M30 13l-6 1M30 13l6 4`, '0 -1 38 30', 'body');
  if (by === 'child') return drawing(`${one}M25.5 15a3 3 0 1 1 0 .1M28.5 18v5M28.5 23l-3 5M28.5 23l3 5M28.5 20l4-2M28.5 20l-3 2`, '0 -1 34 30', 'body');
  if (by === 'goat') return drawing(`${one}M25 28v-7M36 28v-7M24 20c3-2 8-1 11 0l2-4 3-1-2-3-3 1-1 4M36 12l-1-3`, '0 -1 42 30', 'body');
  return drawing(one, self === 'child' ? '-6 -14 36 43' : '0 -1 24 30', 'body');
}
