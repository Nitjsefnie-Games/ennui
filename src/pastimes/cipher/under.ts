import type { Habit, Life } from '../../core/types.ts';
import { h } from '../../ui/dom.ts';
import type { Host } from '../../ui/view.ts';
import { asWritten } from '../../ui/words.ts';
import { signArt } from './art.ts';
import { complaint, PLACES, sayCarved } from './below.ts';
import { goodFor, GOODS, inFewWords, pileOf, type Good, type Pile } from './carved.ts';
import type { Cipher } from './rules.ts';

/** The place where they carve: what is to stand on the wall, and everything that it could be, by what it would be good for there. */

const FULL = 'There is room for six, and the seventh is there already. One of them would have to be rubbed out first.';
const WHY: Readonly<Record<Pile['top'][number]['why'], (x: Pile['top'][number]) => string>> = {
  most: ({ h: x }) => `Has done something ${x.done === 1 ? 'once' : `${x.done} times`}, more often than any other.`,
  newest: () => 'The newest.',
  first: () => 'The oldest.',
  alike: ({ n }) => `One of ${n} that are the same but for one word.`,
  never: () => 'Has never done anything.',
};
/** What is on each of the heaps, as whoever looks for that would say it, and what is said of a line from there. */
const HEAPS: Readonly<Record<Good, readonly [wants: string, says: string]>> = {
  light: ['Something to read by', 'It is good for the light.'],
  back: ['Whoever goes is called back', 'It calls somebody back.'],
  stay: ['Somebody is told to stay', 'It keeps somebody there.'],
  wakes: ['Nobody sleeps for long', 'It wakes everybody.'],
  tames: ['Less of what there is too much of', 'It is good against too much of something.'],
  stones: ['Something about the stones', 'It has to do with the stones.'],
  none: ['Neither good nor harm, but it looks well', 'It does the yard neither good nor harm.'],
  harm: ['Less of a yard', 'There will be less of the yard for it.'],
};
export interface Laid { good: Good | ''; wall: boolean }
export const newPile = (): Laid => ({ good: '', wall: false });

export function belowPage(s: Cipher, life: Life, host: Host, laid: Laid, redraw: () => void): HTMLElement {
  const { lines, pile } = s.below;
  // What is alike down there is so by the names that the rules know, and each is called what every page calls it.
  const { habits } = asWritten(life);
  const called = ({ id, name }: Pick<Habit, 'id' | 'name'>): string => life.habits.find((x) => x.id === id)?.name ?? name;
  const lying = habits.filter((x) => pile.includes(x.id) && !lines.some((l) => l.id === x.id));
  const full = lines.length >= PLACES;
  const first = pileOf(habits).top.filter((x) => lying.includes(x.h));
  const heaps = new Map<Good | 'top', Habit[]>([['top', first.map((x) => x.h)]]);
  for (const x of lying) { const good = goodFor(inFewWords(x)); heaps.set(good, [...(heaps.get(good) ?? []), x]); }
  // Whatever has been of most use up there lies highest, and what is the same twice over lies there once.
  for (const [x, all] of heaps) if (x !== 'top') heaps.set(x, all.toSorted((a, b) => b.done - a.done).filter((a, i, some) => some.findIndex((b) => b.name === a.name && sayCarved(inFewWords(b)) === sayCarved(inFewWords(a))) === i));
  const card = (x: Habit, top: boolean) => {
    const line = sayCarved(inFewWords(x));
    const why = top ? first.find((y) => y.h === x) : undefined;
    const say = why ? `${WHY[why.why](why)} ${HEAPS[goodFor(inFewWords(x))][1]}` : line;
    return h('button', { class: 'scrap', 'data-at': `carve-${x.id}`, 'aria-disabled': String(full), 'aria-label': `Have “${called(x)}” cut. ${say}`, onclick: () => (full ? host.hinder(FULL) : host.deed('carve', { habit: `h${x.id}` })) }, h('b', {}, called(x)), h('small', {}, say));
  };
  const { signs } = s.tongue;
  const mine = lines.map((l) => {
    const now = habits.find((x) => x.id === l.id);
    const old = !now ? ' It is gone up there by now.' : now.name !== l.name || (l.at !== undefined && now.made > l.at) ? ' You have written it anew since.' : '';
    const name = old ? l.name : called(l);
    return h('div', { class: 'groove' }, h('p', {}, h('b', {}, name), h('span', { class: 'read' }, sayCarved(l)), h('small', {}, `${HEAPS[goodFor(l)][1]}${old}`)),
      h('button', { 'data-at': `spare-${l.id}`, 'aria-label': `Have “${name}” rubbed out`, onclick: () => host.deed('spare', { habit: `h${l.id}` }) }, 'Rub out'));
  });
  return h('section', { class: 'page below-page', 'aria-label': 'Where they carve' },
    s.below.been === 1 && lines.length === 0 && h('p', { class: 'heap', role: 'img', 'aria-label': 'Three signs from the heap in a row: not, many, then' }, ...(['not', 'many', 'then'] as const).map((x) => {
      const el = h('i', { class: 'glyph' });
      el.innerHTML = signArt(signs[x]);
      return h('span', {}, el, h('small', { class: 'slip' }, x));
    })),
    lines.length === 0 && h('p', { class: 'note' }, `This is the wall that you will find in another life. ${complaint(habits, called)}`),
    h('details', { class: 'grooves', open: laid.wall, ontoggle: (e: Event) => { laid.wall = (e.currentTarget as HTMLDetailsElement).open; } },
      h('summary', { 'data-at': 'wall' }, lines.length === 0 ? 'Nothing of yours stands on it yet' : `On it: ${lines.length} of yours, and room for ${PLACES - lines.length === 0 ? 'no more' : `${PLACES - lines.length} more`}`), ...mine,
      h('p', { class: 'groove' }, h('span', { class: 'read' }, 'You do not go.'), h('small', {}, ' It has always been there.')),
      h('p', { class: 'groove open' }, lines.length === 0 ? 'Whoever says nothing gets what there would have been in any case. Once one of yours stands here, there will be a yard again.' : 'It goes along by itself. Once you have read a line there, it is kept, for as long as you like.')),
    first.length > 0 && h('div', { class: 'scraps', role: 'group', 'aria-label': 'What lies on top, to be cut' }, h('p', { class: 'note' }, 'What would you like to have there? These lie on top.'), ...heaps.get('top')!.map((x) => card(x, true))),
    // Everything else lies closed, by what somebody would be looking for, and one heap is open at a time.
    ...GOODS.filter((x) => heaps.has(x)).map((x) => h('details', { class: 'grooves', open: laid.good === x, ontoggle: (e: Event) => { const { open } = e.currentTarget as HTMLDetailsElement; if (open === (laid.good === x)) return; laid.good = open ? x : ''; redraw(); } },
      h('summary', { 'data-at': `heap-${x}` }, h('span', {}, HEAPS[x][0], h('small', {}, ` ${heaps.get(x)!.length}`))), ...(laid.good === x ? heaps.get(x)!.map((y) => card(y, false)) : []))),
    h('div', { class: 'laid foot' }, h('button', { class: 'main', 'data-at': 'climb', onclick: () => host.deed('climb') }, 'Climb back up')));
}
