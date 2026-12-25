import { h } from '../../ui/dom.ts';
import { INK } from './strip.ts';

/** What is drawn on the page and what it means, for whoever asks. `on` is where there is any of it: on every picture, with a card open, with one of the player's own open (`here`), on the lines of one that is being written, also where some of them are grey, and where somebody has to be found out. */
type On = 'strip' | 'card' | 'here' | 'lines' | 'odd' | 'passes' | 'pale';
const ring = (fill: string, r = 4) => `<circle cx="17" cy="9" r="${r}" fill="${fill}" stroke="${fill === INK.no ? INK.no : INK.wick}" stroke-width="1.6"/>`;
const stroke = (x: number, n: number) => Array.from({ length: n }, (_, i) => `<path d="M${x + i * 3} 0v9" stroke="${INK.draught}" stroke-width="2"/>`).join('');
const MARKS: readonly (readonly [on: On, drawn: string, say: string])[] = [
  ['strip', `<path d="M0 18V7l34 5v6z" fill="${INK.tallow}"/>`, 'The tallow in the dish.'],
  ['strip', `<path d="M0 14 32 4" stroke="${INK.wick}" stroke-width="1.6"/>`, 'The wick. It smokes when it is long.'],
  ['strip', `${stroke(5, 1)}${stroke(13, 2)}${stroke(23, 3)}`, 'A draught arrives: a sigh, a gust, a gale.'],
  ['strip', `<path d="M4 14h26v4H4z" fill="${INK.hand}"/>`, 'A hand is round the flame.'],
  ['strip', `<path d="M9 0h16v18H9z" fill="${INK.night}"/>`, 'It is dark.'],
  ['strip', `<path d="M16 0h2v18h-2zM12 18l5-7 5 7z" fill="${INK.night}"/>`, 'It goes out, and is lit again at once.'],
  ['strip', `<path d="M3 2.5h28" stroke="${INK.guest}" stroke-width="5" stroke-dasharray="3 3"/>`, 'There is no match in the house.'],
  ['strip', `<circle cx="14" cy="7" r="4" fill="${INK.guest}"/><circle cx="20" cy="6" r="3.5" fill="${INK.guest}"/><path d="M17 11v7" stroke="${INK.guest}" stroke-dasharray="3 2"/>`, 'Somebody comes. Beside the name of the evening it says what for.'],
  ['passes', `<path d="M7 1h20v16H7z" fill="none" stroke="${INK.passer}" stroke-width="1.6" stroke-dasharray="3 2"/>`, 'Somebody passes, and it burns for them. A whole frame: it is dark.'],
  ['card', ring(INK.paper), 'The card was asked, and says yes.'],
  ['card', ring(INK.no), 'It was asked, and says no.'],
  ['card', ring(INK.paper, 1.8), 'It was asked, and could not have done anything.'],
  ['here', ring(INK.paper), 'It was asked, and did what stands on it. On an older evening: it would have.'],
  ['here', ring(INK.no), 'It was asked, and did nothing.'],
  ['here', ring(INK.would).replace(INK.wick, INK.passer), 'With your curtain it would have said no on an older evening. That may have gone unnoticed.'],
  ['here', ring(INK.paper, 1.8), 'It was asked, and had nothing to do then.'],
  ['odd', '<path d="m17 3 6 11H11z" fill="#fffaf0" stroke="#2b2030" stroke-width="1.6"/>', 'It was done, and nobody had asked.'],
  ['strip', `<path d="M7 2h20v14H7z" fill="none" stroke="${INK.no}" stroke-width="3"/>`, 'What would show a card up.'],
  ['lines', `<path d="M2 4h30M2 14h30" stroke="rgb(42 28 54 / 0.3)"/><circle cx="21" cy="4" r="3" fill="${INK.paper}" stroke="${INK.wick}"/><circle cx="9" cy="14" r="2.4" fill="${INK.paper}" stroke="${INK.wick}"/>`, 'The same marks by number, small to large. The top row is the first picture, and each row below it another evening.'],
  ['lines', `<path d="M0 0h16v18H0z" fill="rgb(75 58 156 / 0.4)"/><path d="M15 0h3v18h-3z" fill="${INK.passer}"/>`, 'A curtain: the card says no to what is under it.'],
  ['pale', `<path d="M0 0h34v18H0z" fill="rgb(219 227 207)" stroke="rgb(42 28 54 / 0.35)" stroke-dasharray="3 2"/><circle cx="17" cy="9" r="3" fill="none" stroke="rgb(42 28 54 / 0.35)"/>`, 'Grey: it is of no use tonight, they know it, or you have tried it for nothing.'],
];
export const legend = (on: readonly On[]): HTMLElement => h('dl', {}, ...MARKS.filter(([x]) => on.includes(x)).map(([, drawn, say]) => {
  const swatch = h('dt', { 'aria-hidden': 'true' });
  swatch.innerHTML = `<svg viewBox="0 0 34 18" width="34" height="18">${drawn}</svg>`;
  return h('div', {}, swatch, h('dd', {}, say));
}));
export type { On };
