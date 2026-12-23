import type { Habit, Life } from '../../core/types.ts';
import { h } from '../../ui/dom.ts';
import type { Host } from '../../ui/view.ts';
import { signArt } from './art.ts';
import { complaint, PLACES, sayCarved } from './below.ts';
import { inFewWords, pileOf, type Pile } from './carved.ts';
import type { Cipher } from './rules.ts';
import { the, type Thing } from './tongue.ts';

/** The place where they carve: what is to stand on the wall, and everything that it could be. */

const FULL = 'There is room for six, and the seventh is there already. One of them would have to be rubbed out first.';
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const WHY: Readonly<Record<Pile['top'][number]['why'], (x: Pile['top'][number]) => string>> = {
  most: ({ h: x }) => `Has done something ${x.done === 1 ? 'once' : `${x.done} times`}, more often than any other.`,
  newest: () => 'The newest.',
  first: () => 'The oldest.',
  alike: ({ n }) => `One of ${n} that are the same but for one word.`,
  never: () => 'Has never done anything.',
};

/** `opened` are the heaps that are laid out, by whom they are about. */
export function belowPage(s: Cipher, life: Life, host: Host, opened: Set<string>): HTMLElement {
  const { lines, pile } = s.below;
  const lying = life.habits.filter((x) => pile.includes(x.id) && !lines.some((l) => l.id === x.id));
  const { top } = pileOf(life.habits);
  const full = lines.length >= PLACES;
  const card = (x: Habit, why = '') => h('button', { class: 'scrap', 'data-at': `carve-${x.id}`, 'aria-disabled': String(full), 'aria-label': `Have “${x.name}” cut. ${why}`, onclick: () => (full ? host.hinder(FULL) : host.deed('carve', { habit: `h${x.id}` })) },
    h('b', {}, x.name), h('small', {}, why || sayCarved(inFewWords(x))));
  const first = top.filter((x) => lying.includes(x.h));
  const rest = lying.filter((x) => !first.some((y) => y.h === x));
  const heaps = new Map<Thing, Habit[]>();
  for (const x of rest) {
    const { w } = inFewWords(x).when;
    if (w !== '') heaps.set(w, [...(heaps.get(w) ?? []), x]);
  }
  const { signs } = s.tongue;
  const mine = lines.map((l) => {
    const now = life.habits.find((x) => x.id === l.id);
    const old = !now ? ' It is gone up there by now.' : now.name !== l.name || sayCarved(inFewWords(now)) !== sayCarved(l) ? ' You have written it anew since.' : '';
    return h('div', { class: 'groove' }, h('p', {}, h('b', {}, l.name), h('span', { class: 'read' }, sayCarved(l)), old !== '' && h('small', {}, old)),
      h('button', { 'data-at': `spare-${l.id}`, 'aria-label': `Have “${l.name}” rubbed out`, onclick: () => host.deed('spare', { habit: `h${l.id}` }) }, 'Rub out'));
  });
  return h('section', { class: 'page below-page', 'aria-label': 'Where they carve' },
    s.below.been === 1 && h('p', { class: 'heap', role: 'img', 'aria-label': 'Three signs from the heap in a row: not, many, then' }, ...(['not', 'many', 'then'] as const).map((x) => {
      const el = h('i', { class: 'glyph' });
      el.innerHTML = signArt(signs[x]);
      return h('span', {}, el, h('small', { class: 'slip' }, x));
    })),
    s.below.been === 1 && lines.length === 0 && h('p', { class: 'note' }, 'They have taken three signs from the heap of those that were left over up there, and have put them in a row. “Not many, then.” They have been keeping count of who comes.'),
    h('p', { class: 'note' }, lines.length === 0 ? `This is the wall that you will find in another life. ${complaint(life.habits)}` : 'This is the wall that you will find in another life. What you have had cut goes along by itself.'),
    h('div', { class: 'grooves', role: 'group', 'aria-label': 'What is to stand on the wall' }, ...mine,
      !full && h('p', { class: 'groove open' }, lines.length === 0 ? 'Whoever says nothing gets what there would have been in any case. Once one of yours stands here, there will be a yard again.' : `There is room for ${['', 'one', 'two', 'three', 'four', 'five'][PLACES - lines.length]} more. Whatever stays empty is filled as it always is.`),
      h('p', { class: 'groove' }, h('span', { class: 'read' }, 'You do not go.'), h('small', {}, ' It has always been there.'))),
    lying.length > 0 && h('div', { class: 'scraps', role: 'group', 'aria-label': 'What lies there to be cut' }, h('p', { class: 'note' }, full ? 'The rest stays where it is.' : 'Which is to stand there?'),
      ...first.map((x) => card(x.h, WHY[x.why](x))),
      ...[...heaps].sort((a, b) => b[1].length - a[1].length).map(([w, all]) => h('details', { open: opened.has(w), ontoggle: (e: Event) => { if ((e.currentTarget as HTMLDetailsElement).open) opened.add(w); else opened.delete(w); } },
        h('summary', { 'data-at': `heap-${w}` }, `${cap(the(w))}, ${all.length}`), ...all.sort((a, b) => a.name.localeCompare(b.name)).map((x) => card(x))))),
    h('div', { class: 'laid foot' }, h('button', { class: 'main', 'data-at': 'climb', onclick: () => host.deed('climb') }, 'Climb back up')));
}
