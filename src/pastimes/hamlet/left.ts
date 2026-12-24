import type { Place } from './rules.ts';

const LINE = 'M68 60v-6h2.500v6zM68 50v-6h2.500v6zM68 40v-6h2.500v6zM68 30v-6h2.500v6z';
/** What the nights that have been had have left standing about here, for whoever has had them so often: drawn beside the landmark of a place, in the same 72 by 60. */
const LEFT: readonly { of: string; times: number; at: readonly (Place | '')[]; d: string }[] = [
  // A line in chalk through the village, and then up to the Watch.
  { of: 'hamlet.turns', times: 1, at: ['', 'field', 'wood'], d: LINE },
  { of: 'hamlet.turns', times: 2, at: ['watch'], d: LINE },
  // Four rings of greener grass.
  { of: 'hamlet.year', times: 2, at: ['field', 'wood', 'chandlery', 'watch'], d: 'M53 60l2-7 1 7 2-10 2 10 2-7 2 7z' },
  // A book, open.
  { of: 'hamlet.guard', times: 1, at: ['watch'], d: 'M3 60v-6l7 2 7-2v6l-7 1z' },
  // A scarf on the post, and a sign beside it.
  { of: 'hamlet.rounds', times: 2, at: ['edge'], d: 'M29 32l17 2v5l-17-2zM30 38l5 1-4 15-5-1z' },
  { of: 'hamlet.lamp', times: 2, at: ['edge'], d: 'M57 60V46H48V34h20v12h-9v14z' },
];
export const leftAt = (at: Place | '', had: Readonly<Record<string, number>>): string => LEFT.map((x) => (x.at.includes(at) && (had[x.of] ?? 0) >= x.times ? x.d : '')).join('');
/** Four words scratched round the bucket. */
export const leftOnIt = (had: Readonly<Record<string, number>>): string => (had['hamlet.year'] ? 'M14 44h3v6h-2.4zM18.500 44h3v6h-3zM23 44h3v6h-3zM27.500 44h3l-.6 6h-2.400z' : '');
