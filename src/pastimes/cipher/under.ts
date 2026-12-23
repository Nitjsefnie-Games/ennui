import type { Habit, Life } from '../../core/types.ts';
import { h } from '../../ui/dom.ts';
import type { Host } from '../../ui/view.ts';
import { signArt } from './art.ts';
import { complaint, PLACES, sayCarved } from './below.ts';
import { inFewWords, pileOf, type Pile } from './carved.ts';
import type { Cipher } from './rules.ts';
import { the, THINGS, type Thing } from './tongue.ts';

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
  const card = (x: Habit, why = sayCarved(inFewWords(x))) => h('button', { class: 'scrap', 'data-at': `carve-${x.id}`, 'aria-disabled': String(full), 'aria-label': `Have “${x.name}” cut. ${why}`, onclick: () => (full ? host.hinder(FULL) : host.deed('carve', { habit: `h${x.id}` })) },
    h('b', {}, x.name), why !== '' && h('small', {}, why));
  const first = top.filter((x) => lying.includes(x.h));
  const rest = lying.filter((x) => !first.some((y) => y.h === x));
  const heaps = new Map<Thing, Habit[]>();
  for (const x of rest) {
    const { w } = inFewWords(x).when;
    if (w !== '') heaps.set(w, [...(heaps.get(w) ?? []), x]);
  }
  /** Those that would be cut in the same words lie under one line. Nothing changes its place while somebody takes from it. */
  const heap = (all: readonly Habit[]) => {
    const said = new Map<string, Habit[]>();
    for (const x of all) said.set(sayCarved(inFewWords(x)), [...(said.get(sayCarved(inFewWords(x))) ?? []), x]);
    return [...said].sort((a, b) => a[0].localeCompare(b[0])).map(([line, those]) => (those.length === 1 ? card(those[0]!) : fold(line, `${line.replace(/\.$/, '')}, ${those.length} times`, those.map((x) => card(x, '')))));
  };
  const fold = (key: string, say: string, all: readonly HTMLElement[]) => h('details', { open: opened.has(key), ontoggle: (e: Event) => { if ((e.currentTarget as HTMLDetailsElement).open) opened.add(key); else opened.delete(key); } }, h('summary', { 'data-at': `heap-${key}` }, say), ...all);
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
    s.below.been === 1 && lines.length === 0 && h('p', { class: 'note' }, 'Three signs from the heap of those that were left over up there. They have been keeping count of who comes.'),
    h('p', { class: 'note' }, lines.length === 0 ? `This is the wall that you will find in another life. ${complaint(life.habits)}` : 'This is the wall that you will find in another life. What you have had cut goes along by itself.'),
    h('div', { class: 'grooves', role: 'group', 'aria-label': 'What is to stand on the wall' }, ...mine,
      !full && h('p', { class: 'groove open' }, lines.length === 0 ? 'Whoever says nothing gets what there would have been in any case. Once one of yours stands here, there will be a yard again.' : `There is room for ${['', 'one', 'two', 'three', 'four', 'five'][PLACES - lines.length]} more. Whatever stays empty is filled as it always is.`),
      h('p', { class: 'groove' }, h('span', { class: 'read' }, 'You do not go.'), h('small', {}, ' It has always been there.'))),
    lying.length > 0 && h('div', { class: 'scraps', role: 'group', 'aria-label': 'What lies there to be cut' }, h('p', { class: 'note' }, full ? 'The rest stays where it is.' : 'Which is to stand there?'),
      ...first.map((x) => card(x.h, WHY[x.why](x))),
      ...[...heaps].sort((a, b) => THINGS.indexOf(a[0]) - THINGS.indexOf(b[0])).map(([w, all]) => fold(w, `${cap(the(w))}, ${all.length}`, heap(all)))),
    h('div', { class: 'laid foot' }, h('button', { class: 'main', 'data-at': 'climb', onclick: () => host.deed('climb') }, 'Climb back up')));
}
