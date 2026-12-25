import { quoted } from '../core/chronicle.ts';
import { inTurn, SAME, type Trial, type Tries } from './bench.ts';
import { wholeRows } from './beyond.ts';
import { h } from './dom.ts';
import { inFrames, OPENED } from './frames.ts';
import { ABOUT, seek, type Choice, type Shelf } from './lists.ts';
import { saysAll, wordsIn } from './words.ts';

/** More than so many are looked through by a word or by their headings, and not one after the other. */
const LONG = 15;
/** What is chosen in a list that shows only what is near, for all the rest. */
const ELSE = '?';
/** More than so many are laid out as well where each can be tried: of two there is as much to be seen on the card. */
const SOME = 2;
/** So many of those that were met last stand together. */
const LATE = 8;

const wordOf = (o: HTMLOptionElement): Choice => [o.value, o.text, Number(o.dataset.met ?? -1), o.dataset.more];
/** What stands in a list, under its headings, and first of all what stands under none. */
const shelvesOf = (list: HTMLSelectElement): Shelf<Choice>[] => [
  { label: '', of: [...list.querySelectorAll<HTMLOptionElement>(':scope > option')].map(wordOf) }, ...[...list.querySelectorAll('optgroup')].map((g) => ({ label: g.label, of: [...g.querySelectorAll('option')].map(wordOf) })),
].filter((x) => x.of.length > 0);
const latest = (all: readonly Choice[]): Choice[] => all.filter(([, , met = -1]) => met >= 0).sort((a, b) => b[2]! - a[2]!).slice(0, LATE);

/** A long list laid out over the sheet: a field for a word, and the headings, each of which opens. `keys` says that somebody goes by them, and `choose` hears what was chosen, or nothing. With `tries` each word has a key of its own that says what the cards would come to with it: the list stays open, and the numbers stand beside each other. */
export function lookThrough(called: string, all: readonly Shelf<Choice>[], now: string, keys: boolean, choose: (value: string | undefined) => void, tries?: Tries): void {
  let chosen: string | undefined;
  const pick = (value: string) => { chosen = value; box.close(); };
  /** What it goes by is said where that may be why it is there. */
  const word = ([value, say, , more]: Choice): HTMLElement => {
    const el = h('button', { class: 'word', 'aria-current': value === now && 'true', onclick: () => pick(value) }, say, sought() !== '' && !!more && !saysAll(say, wordsIn(sought())) && h('small', {}, more));
    return tries?.can(value) ? tryable(el, value, say) : el;
  };
  /** Whatever is being tried just now, by its word: it stands in more than one place, and is known in each. */
  const asked = new Map<string, Set<(x: Trial) => void>>();
  function tryable(el: HTMLElement, value: string, called: string): HTMLElement {
    const said = h('small', { class: 'came', role: 'status' });
    const key = h('button', { class: 'try-it', 'aria-label': `Try “${called}”`, onclick: () => { if (!key.hasAttribute('aria-disabled')) ask(); } }, 'try');
    const tell = ({ number, way, say, takes, left }: Trial) => {
      // “271 a night” is no number of points, and nobody takes it for one.
      if (left) { key.replaceChildren(...(left.n === 0 ? ['none'] : [String(left.n), h('small', {}, 'a night')])); over.textContent = left.over; } else key.textContent = number;
      key.className = `try-it known${left ? ' left' : way > 0 ? ' good' : way < 0 ? ' harm' : ''}`;
      key.setAttribute('aria-disabled', 'true');
      said.replaceChildren(quoted(say), takes ? h('b', {}, ` ${quoted(takes)}`) : '');
    };
    const waits = () => { key.textContent = '…'; key.setAttribute('aria-disabled', 'true'); key.classList.add('asked'); };
    const ask = () => {
      waits();
      asked.set(value, new Set([tell]));
      inFrames((function* (): Generator<void, void> { const x = yield* tries!.ask(value); for (const hear of asked.get(value)!) hear(x); asked.delete(value); })(), () => box.isConnected, OPENED);
    };
    const [known, others] = [tries!.known(value), asked.get(value)];
    if (known) tell(known);
    else if (others) { waits(); others.add(tell); }
    return h('div', { class: 'tried-word' }, el, key, said);
  }
  const isIn = (of: readonly Choice[]) => of.some(([v]) => v === now);
  const fold = ({ label, of }: Shelf<Choice>, open: boolean): HTMLElement => {
    // One that is open from the beginning says so as well, and nobody has pressed it.
    let pressed = !open;
    const it: HTMLDetailsElement = h('details', { class: 'shelf', open, ontoggle: () => { if (it.open && pressed) (it.querySelector('[aria-current]') ?? it).scrollIntoView({ block: 'nearest' }); pressed = true; } },
      h('summary', {}, h('span', {}, label, isIn(of) && h('small', {}, of.find(([v]) => v === now)![1]))), ...of.map(word));
    return it;
  };
  const [shelves, said, over] = [h('div', { class: 'shelves' }), h('p', { class: 'note', role: 'status' }), h('p', { class: 'note counted-by' })];
  const field = h('input', { type: 'search', 'aria-label': `${called}: look for a word`, placeholder: 'Find one: a word, or a place', oninput: () => draw() });
  const sought = () => field.value.trim();
  const draw = () => {
    if (sought() !== '') {
      const found = seek(all, sought());
      const n = found.reduce((sum, x) => sum + x.of.length, 0);
      said.textContent = n === 0 ? 'Nothing here says that.' : `${n} of ${all.reduce((sum, x) => sum + x.of.length, 0)} words.`;
      return shelves.replaceChildren(...found.flatMap(({ label, of }) => [label && h('h3', {}, label), ...of.map(word)]));
    }
    said.textContent = '';
    // What this is about and its own place come first. What was met last stands in its place as well.
    const [bare, named, late] = [all.filter((x) => x.label === ''), all.filter((x) => x.label !== ''), latest(all.flatMap((x) => x.of))];
    const near = named[0]?.label === ABOUT ? 2 : 1;
    // What has been tried on these cards comes before all else in a long list, the best of it first, and stands in its own place as well.
    const tried = all.flatMap((x) => x.of).flatMap((x) => { const y = tries?.known(x[0]); return y && y.number !== SAME ? [[x, y] as const] : []; }).sort(([, a], [, b]) => inTurn(a, b)).map(([x]) => x);
    shelves.replaceChildren(...(tried.length > 0 && all.reduce((n, x) => n + x.of.length, 0) > LONG ? [fold({ label: 'Tried on these cards', of: tried }, true)] : []), ...bare.flatMap((x) => x.of.map(word)), ...named.slice(0, near).map((x, i) => fold(x, i === 0)), ...(late.length > 0 && named.length > 1 ? [fold({ label: 'Met last', of: late }, false)] : []), ...named.slice(near).map((x) => fold(x, false)));
  };
  const box = h('dialog', { class: 'finder', 'aria-label': called,
    onclick: (e: Event) => { if (e.target === box) box.close(); },
    onclose: () => { box.remove(); choose(chosen); },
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
  h('div', { class: 'head' }, h('h2', {}, called), h('button', { 'aria-label': 'Close the list', onclick: () => box.close() }, '×')), h('div', { class: 'seek' }, field, said, over), shelves);
  draw();
  (document.querySelector('dialog[open]') ?? document.body).append(box);
  box.showModal();
  wholeRows(box)(shelves);
  // Under a thumb the keys of the screen would cover what there is to choose from.
  if (keys || matchMedia('(pointer: fine)').matches) field.focus();
}

/**
 * A list that shows all of what is chosen in it, in as many lines as that takes: a list by itself cuts it off where its arrow is. The list lies over the words, unseen, and is what is pressed.
 * A long one is laid out by `lookThrough` when it is opened, and so are `all` words, where the list has only those that are near, once somebody wants another one. It is still a list for whoever goes by keys or has it read out: the arrows and first letters change it where it stands.
 */
export function whole(list: HTMLSelectElement, all?: readonly Shelf<Choice>[], tries?: Tries): HTMLElement {
  const said = h('span', { 'aria-hidden': 'true' });
  const isLong = () => list.options.length > (tries ? SOME : LONG);
  let now = list.value;
  if (all) list.append(h('option', { value: ELSE }, 'something else: look for it'));
  const open = (keys: boolean) => lookThrough((list.getAttribute('aria-label') ?? list.labels[0]?.firstChild?.textContent ?? '').trim().replace(/:$/, ''), all ?? shelvesOf(list), list.value, keys, (value) => {
    // By now the press is over, and a phone does not take this for one on the list.
    list.focus({ preventScroll: true });
    if (value === undefined || value === list.value) return;
    list.value = value;
    if (list.value !== value) list.append(h('option', { value, selected: true }, all?.flatMap((x) => x.of).find(([v]) => v === value)?.[1] ?? value));
    list.dispatchEvent(new Event('change'));
  }, tries);
  const el = h('span', { class: 'in-full', onclick: (e: Event) => {
    if (!isLong()) return;
    // A label round it would press the list as well.
    e.preventDefault();
    open(false);
  } }, said, list);
  // Before anybody else hears of it: that is no word for a card.
  list.addEventListener('change', (e) => {
    if (list.value !== ELSE) return void (now = list.value);
    e.stopImmediatePropagation();
    list.value = now;
    open(false);
  }, { capture: true });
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
