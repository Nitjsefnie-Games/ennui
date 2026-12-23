import { quoted } from '../core/chronicle.ts';
import { h, reduced } from './dom.ts';

/** Something that is offered, beside what there is to do. */
export interface Offer {
  key: string;
  /** The pastime on whose page alone it is offered, or '' for every page. */
  p: string;
  say: string;
  /** What comes of it, or whom it is about. */
  note: string;
  /** How it stands, for one that is not quite an offer: a class of the style sheet. */
  odd?: string;
  go(): void;
}

/** Milliseconds for which an offer has to have been gone to be new when it comes back: ennui is spent and earned again. */
const FORGOTTEN = 60_000;
/** Milliseconds after a change in which a finger may still be on its way to what was there before. */
const ON_ITS_WAY = 700;

/** What has been offered, the oldest first, and which of it somebody has heard of. */
export class Met {
  readonly #met = new Map<string, { p: string; gone?: number; told?: true }>();

  /** Those that are offered on the page `shown` at this moment, the newest first. Of several that are new, the later is the newer one. */
  sort<T extends Pick<Offer, 'key' | 'p'>>(all: readonly T[], shown: string, now: number): T[] {
    const here = new Set(all.map((o) => o.key));
    for (const [key, met] of this.#met) {
      if (here.has(key)) delete met.gone;
      // Of what belongs to another page nobody can say that it is gone.
      else if (met.p === '' || met.p === shown) met.gone ??= now;
      if (met.gone !== undefined && now - met.gone > FORGOTTEN) this.#met.delete(key);
    }
    for (const { key, p } of all) if (!this.#met.has(key)) this.#met.set(key, { p });
    const order = [...this.#met.keys()];
    return [...all].sort((a, b) => order.indexOf(b.key) - order.indexOf(a.key));
  }

  /** Those of them that nobody has been told of. From now on, somebody has. */
  untold<T extends Pick<Offer, 'key'>>(all: readonly T[]): T[] {
    const fresh = all.filter((o) => !this.#met.get(o.key)!.told);
    for (const o of fresh) this.#met.get(o.key)!.told = true;
    return fresh;
  }
}

/** So many words from the beginning of it, as something that goes on. A name that is left in the middle still ends as one. */
function begun(words: readonly string[], n: number): string {
  const said = words.slice(0, n).join(' ').replace(/[\s,;:.“]+$/, '');
  return `${said}…${'”'.repeat(Math.max(0, said.split('“').length - said.split('”').length))}`;
}
/** As many whole words of a text as fit, or nothing where not even the first one does. */
function cut(text: string, fits: (text: string) => boolean): string {
  if (fits(text)) return text;
  const words = text.split(' ');
  let [some, tooMany] = [0, words.length];
  while (tooMany - some > 1) {
    const n = (some + tooMany) >> 1;
    if (fits(begun(words, n))) some = n;
    else tooMany = n;
  }
  return some > 0 ? begun(words, some) : '';
}
/** What there is room for of an offer. What it is comes before what comes of it, and no word is ever cut through. */
export function fitted({ say, note }: Pick<Offer, 'say' | 'note'>, fits: (say: string, note: string) => boolean): { say: string; note: string } {
  if (fits(say, '')) return { say, note: cut(note, (some) => fits(say, some)) };
  return { say: cut(say, (some) => fits(some, '')) || begun(say.split(' '), 1), note: '' };
}

/** One row of the same height whatever is on offer: the newest, and a way to all the others. */
export class Offers {
  readonly #newest = h('button', { class: 'newest', onclick: () => this.#press() });
  readonly #more = h('button', { class: 'others', 'aria-haspopup': 'dialog', onclick: () => this.#list() });
  readonly #aloud = h('p', { class: 'unseen', role: 'status' });
  readonly el = h('div', { class: 'offers', role: 'group', 'aria-label': 'What is on offer' }, this.#newest, this.#more, this.#aloud);
  readonly #open: (body: HTMLElement) => void;
  readonly #close: () => void;
  readonly #elsewhere: () => void;
  readonly #met = new Met();
  readonly #room = new ResizeObserver(() => this.#fit());
  #all: Offer[] = [];
  #drawn = '';
  #changed = 0;
  #hush = 0;

  /** `elsewhere` puts the focus on what is left on the page once nothing is on offer. */
  constructor(open: (body: HTMLElement) => void, close: () => void, elsewhere: () => void) {
    this.#open = open;
    this.#close = close;
    this.#elsewhere = elsewhere;
    this.#room.observe(this.el);
  }

  /** Has something else in the same row, before what is offered. */
  beside(el: HTMLElement): void {
    this.el.prepend(el);
    this.#room.observe(el);
  }

  /** `all` has what is likely to be newest last. With `heard` false nobody would hear of them now, and they are told of later. */
  show(all: readonly Offer[], shown: string, heard: boolean): void {
    const now = performance.now();
    this.#all = this.#met.sort(all, shown, now);
    if (heard) this.#tell();
    const [first] = this.#all;
    const print = JSON.stringify([first?.key, first?.say, first?.note, all.length, first?.odd, shown]);
    if (print === this.#drawn) return;
    const [was, , , n] = JSON.parse(this.#drawn || '[]') as [string?, string?, string?, number?];
    this.#drawn = print;
    const focus = [this.#newest, this.#more].find((x) => x === document.activeElement);
    this.#newest.hidden = !first;
    this.#newest.className = `newest ${first?.odd ?? ''}`.trim();
    this.#more.hidden = all.length < 2;
    this.#more.textContent = `${all.length - 1} more`;
    this.#fit();
    if (focus?.hidden) {
      if (first) this.#newest.focus();
      else this.#elsewhere();
    }
    // The row is centred, so that also one more or less moves what is under a finger.
    if (first?.key !== was || Math.min(all.length, 2) !== Math.min(n ?? 0, 2)) this.#changed = now;
    if (first?.key === was) return;
    if (first && !reduced()) this.#newest.animate([{ opacity: 0, translate: '0 6px' }, {}], 600);
  }

  /** The button is as high as its row. In the list of all of them, and to whoever hears it, everything is said in full. */
  #fit(): void {
    const [first] = this.#all;
    if (!first) return;
    const el = this.#newest;
    const some = fitted(first, (say, note) => {
      el.replaceChildren(...said({ say, note }));
      return el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth;
    });
    el.replaceChildren(...said(some));
    if (some.say === first.say && some.note === first.note) el.removeAttribute('aria-label');
    else el.setAttribute('aria-label', quoted(`${first.say}, ${first.note}`));
  }

  /** A finger that was on its way to something else gets to see them all, and has done nothing yet. */
  #press(): void {
    if (performance.now() - this.#changed < ON_ITS_WAY) this.#list();
    else this.#all[0]?.go();
  }

  #list(): void {
    const body = h('div', { class: 'on-offer' }, ...this.#all.map((o) => h('button', { class: 'wide', onclick: () => {
      o.go();
      // Some open a page of their own in the place of this one.
      if (body.isConnected) this.#close();
    } }, ...said(o))));
    this.#open(body);
  }

  #tell(): void {
    const fresh = this.#met.untold(this.#all);
    const [first] = fresh;
    if (!first) return;
    this.#aloud.textContent = quoted(`${fresh.length > 1 ? `${fresh.length} things are on offer. The newest` : 'On offer'}: ${first.say}, ${first.note}.`);
    // It is not there to be come across again.
    clearTimeout(this.#hush);
    this.#hush = window.setTimeout(() => { this.#aloud.textContent = ''; }, 5000);
  }
}

const said = ({ say, note }: Pick<Offer, 'say' | 'note'>) => [h('span', {}, say), ...(note ? [h('small', {}, note)] : [])];
