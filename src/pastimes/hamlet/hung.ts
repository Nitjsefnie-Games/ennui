import type { Trait } from './rules.ts';

/** What hangs at every door on the day of somebody who was like that, each about 12 wide, from where the string goes through it. */
const THINGS: Partial<Record<Trait, string>> = {
  thrifty: 'M-6 1h12v11h-12zM-1 1v5h-5v1.500h5v4.500h2v-4.500h5v-1.500h-5v-5z',
  counts: 'M-6 1h2v11h-2zM-2.500 1h2v11h-2zM1 1h2v11h-2zM4.500 1h2v11h-2z',
  afraid: 'M-3 0h6v2h-6zM-5 3h10l-1.500 10h-7zM-1.500 5v5h3v-5z',
  hungry: 'M-7 2h14c0 6-3 10-7 10s-7-4-7-10z',
  gentle: 'M0 13c-10-6-8-13-3.500-12 2 0 3.500 2 3.500 3.500 0-1.500 1.500-3.500 3.500-3.500 4.500-1 6.500 6-3.500 12z',
  sings: 'M1 0h2c0 3 4 4 4 8-1-2-3-3-4-3v5c0 4-7 4-7 1 0-2 3-3 5-2z',
  why: 'M-5 5c0-7 10-7 10 0 0 3-4 3-4 5h-2.500c0-4 3.500-4 3.500-5 0-3-4-3-4 0zM-1.700 11h3v2.700h-3z',
  tells: 'M-6 1h12v12h-12zM-4 3.500v1.500h8v-1.500zM-4 6.500v1.500h8v-1.500zM-4 9.500v1.500h5v-1.500z',
  restless: 'M-4 0h6v7l5 2v4h-11z',
  stubborn: 'M-6 5h12v9h-12zM-4 5c0-7 8-7 8 0h-2c0-4-4-4-4 0z',
};
/** Where they hang on the string, and how large, for so many of them. One more is put up every year, for as long as there is room. */
const AT = [[1.7, 36], [1.6, 20, 52], [1.4, 13, 36, 59], [1.2, 9, 27, 45, 63]] as const;
/** Every number of a path but those after an M is counted from the last one, so all of it can be made larger, and is put elsewhere by its M. */
const put = (d: string, size: number, x: number, y: number): string => d.replace(/(M?)(-?[\d.]+)(?:([ -])([\d.]+))?/g, (_, m: string, a: string, sep = '', b = '') => {
  const [n, k] = [Number(a) * size, Number(`${sep.trim()}${b}`) * size];
  return `${m}${(m ? n + x : n).toFixed(1)}${b && ` ${(m ? k + y : k).toFixed(1)}`} `;
});
/** In the 72 by 60 of a landmark, before its roof: above that are the names of whoever stands in the row over it. */
export function hung(trait: Trait, years: number): string {
  const thing = THINGS[trait];
  if (!thing) return '';
  const [size, ...at] = AT[Math.max(1, Math.min(years, AT.length)) - 1]!;
  return `M-2 0q38 13 76 0v1.500q-38 13-76 0z${at.map((x) => put(thing, size, x, 0.500 + 6.500 * (1 - ((x - 36) / 38) ** 2))).join('')}`;
}
