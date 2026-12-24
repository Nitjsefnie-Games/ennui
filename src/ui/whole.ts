import { h } from './dom.ts';
import { seek, type Choice, type Shelf } from './lists.ts';
import { saysAll, wordsIn } from './words.ts';

/** More than so many are looked through by a word or by their headings, and not one after the other. */
const LONG = 15;
/** So many of those that were met last stand together. */
const LATE = 8;

const wordOf = (o: HTMLOptionElement): Choice => [o.value, o.text, Number(o.dataset.met ?? -1), o.dataset.more];
/** What stands in a list, under its headings, and first of all what stands under none. */
const shelvesOf = (list: HTMLSelectElement): Shelf<Choice>[] => [
  { label: '', of: [...list.querySelectorAll<HTMLOptionElement>(':scope > option')].map(wordOf) }, ...[...list.querySelectorAll('optgroup')].map((g) => ({ label: g.label, of: [...g.querySelectorAll('option')].map(wordOf) })),
].filter((x) => x.of.length > 0);
const latest = (all: readonly Choice[]): Choice[] => all.filter(([, , met = -1]) => met >= 0).sort((a, b) => b[2]! - a[2]!).slice(0, LATE);

/** A long list laid out over the sheet: a field for a word, and the headings, each of which opens. `keys` says that somebody goes by them, and `choose` hears what was chosen, or nothing. */
export function lookThrough(called: string, all: readonly Shelf<Choice>[], now: string, keys: boolean, choose: (value: string | undefined) => void): void {
  let chosen: string | undefined;
  const pick = (value: string) => { chosen = value; el.close(); };
  /** What it goes by is said where that may be why it is there. */
  const word = ([value, say, , more]: Choice) => h('button', { class: 'word', 'aria-current': value === now && 'true', onclick: () => pick(value) }, say, sought() !== '' && !!more && !saysAll(say, wordsIn(sought())) && h('small', {}, more));
  const isIn = (of: readonly Choice[]) => of.some(([v]) => v === now);
  const fold = ({ label, of }: Shelf<Choice>, open: boolean): HTMLElement => {
    // One that is open from the beginning says so as well, and nobody has pressed it.
    let pressed = !open;
    const it: HTMLDetailsElement = h('details', { class: 'shelf', open, ontoggle: () => { if (it.open && pressed) (it.querySelector('[aria-current]') ?? it).scrollIntoView({ block: 'nearest' }); pressed = true; } },
      h('summary', {}, h('span', {}, label, isIn(of) && h('small', {}, of.find(([v]) => v === now)![1])), h('small', {}, String(of.length))), ...of.map(word));
    return it;
  };
  const [shelves, said] = [h('div', { class: 'shelves' }), h('p', { class: 'note', role: 'status' })];
  const field = h('input', { type: 'search', 'aria-label': `${called}: look for a word`, placeholder: 'Find one: a word, or a place', oninput: () => draw() });
  const sought = () => field.value.trim();
  const draw = () => {
    if (sought() !== '') {
      const found = seek(all, sought());
      const n = found.reduce((sum, x) => sum + x.of.length, 0);
      said.textContent = n === 0 ? 'Nothing here says that.' : `${n} of ${all.reduce((sum, x) => sum + x.of.length, 0)}.`;
      return shelves.replaceChildren(...found.flatMap(({ label, of }) => [label && h('h3', {}, label), ...of.map(word)]));
    }
    said.textContent = '';
    // The first is what this is about. What was met last stands in its own place as well.
    const [bare, [first, ...rest], late] = [all.filter((x) => x.label === ''), all.filter((x) => x.label !== ''), latest(all.flatMap((x) => x.of))];
    shelves.replaceChildren(...bare.flatMap((x) => x.of.map(word)), ...(first ? [fold(first, true)] : []), ...(late.length > 0 && rest.length > 0 ? [fold({ label: 'Met last', of: late }, false)] : []), ...rest.map((x) => fold(x, false)));
  };
  const el = h('dialog', { class: 'finder', 'aria-label': called,
    onclick: (e: Event) => { if (e.target === el) el.close(); },
    onclose: () => { el.remove(); choose(chosen); },
    onkeydown: (e: KeyboardEvent) => {
      const those = [field, ...shelves.querySelectorAll<HTMLElement>('summary, .word')].filter((x) => x.checkVisibility({ contentVisibilityAuto: true }));
      const at = those.indexOf(document.activeElement as HTMLElement);
      const to = e.key === 'ArrowDown' ? at + 1 : e.key === 'ArrowUp' ? at - 1 : undefined;
      // It puts away the keys of a phone as well, so it only leads to the first: the next one chooses it.
      if (e.key === 'Enter' && at === 0 && sought() !== '') shelves.querySelector<HTMLElement>('.word')?.focus();
      else if (to === undefined || at < 0) return;
      else those[to]?.focus();
      e.preventDefault();
    } },
  h('div', { class: 'head' }, h('h2', {}, called), h('button', { 'aria-label': 'Close the list', onclick: () => el.close() }, '×')), h('div', { class: 'seek' }, field, said), shelves);
  draw();
  (document.querySelector('dialog[open]') ?? document.body).append(el);
  el.showModal();
  // Under a thumb the keys of the screen would cover what there is to choose from.
  if (keys || matchMedia('(pointer: fine)').matches) field.focus();
}

/**
 * A list that shows all of what is chosen in it, in as many lines as that takes: a list by itself cuts it off where its arrow is. The list lies over the words, unseen, and is what is pressed.
 * A long one is laid out by `lookThrough` when it is opened. It is still a list for whoever goes by keys or has it read out: the arrows and first letters change it where it stands.
 */
export function whole(list: HTMLSelectElement): HTMLElement {
  const said = h('span', { 'aria-hidden': 'true' });
  const isLong = () => list.options.length > LONG;
  const open = (keys: boolean) => lookThrough((list.getAttribute('aria-label') ?? list.labels[0]?.firstChild?.textContent ?? '').trim().replace(/:$/, ''), shelvesOf(list), list.value, keys, (value) => {
    // By now the press is over, and a phone does not take this for one on the list.
    list.focus({ preventScroll: true });
    if (value === undefined || value === list.value) return;
    list.value = value;
    list.dispatchEvent(new Event('change'));
  });
  const el = h('span', { class: 'in-full', onclick: (e: Event) => {
    if (!isLong()) return;
    // A label round it would press the list as well.
    e.preventDefault();
    open(false);
  } }, said, list);
  const tell = () => { said.textContent = list.selectedOptions[0]?.textContent ?? ''; el.classList.toggle('long', isLong()); };
  list.addEventListener('change', tell);
  list.addEventListener('keydown', (e) => {
    if (!isLong() || !(e.key === 'Enter' || e.key === ' ' || (e.altKey && e.key.startsWith('Arrow')))) return;
    e.preventDefault();
    open(true);
  });
  tell();
  return el;
}
