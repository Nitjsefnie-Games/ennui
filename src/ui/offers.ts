import { quoted } from '../core/chronicle.ts';
import { h, reduced } from './dom.ts';
import type { Offered } from './fold.ts';
import { begun, ended } from './words.ts';

/** Something that is offered, beside what there is to do. */
export interface Offer {
  key: string;
  /** The pastime on whose page alone it is offered, or '' for every page. */
  p: string;
  say: string;
  /** What comes of it, or whom it is about. */
  note: string;
  /** The same in fewer words, for where there is no room for all of them, and in fewer still. */
  brief?: readonly string[];
  /** How it stands, for one that is not quite an offer: a class of the style sheet. */
  odd?: string;
  /** It cannot be had yet, and comes after all that can. */
  later?: true;
  /** Somebody waits there for an answer and will not wait long: it comes before the news. */
  hasty?: boolean;
  /** It is news, and comes before all else for as long as it is. */
  first?: true;
  /** Nobody has ever had it before them: it comes before all but the news until they have, and is kept in mind under its key. This is what it is called where it is out of sight meanwhile: “the bench”. */
  fresh?: string;
  /** It is what somebody saves for, and stays before all that is only on offer until it is had. */
  goal?: boolean;
  /** It asks about something that has just happened, and what is only on offer goes before it for no longer than it takes to be read, while it is new. */
  asks?: true;
  go(): void;
}

/** Milliseconds for which an offer has to have been gone to be new when it comes back: ennui is spent and earned again. */
const FORGOTTEN = 60_000;
/** Milliseconds in which whatever stands in the row can be read and pressed. An offer that was gone for less than `FORGOTTEN` has to be back for that long before it moves anything: some are there for a few seconds at a time. */
const READ = 15_000;
/** Milliseconds after a change in which a finger may still be on its way to what was there before. */
export const ON_ITS_WAY = 700;

/** What has been offered, the oldest first, and which of it somebody has heard of. */
export class Met {
  readonly #met = new Map<string, { p: string; since: number; gone?: number; back?: true; told?: true }>();

  /** Those that are offered on the page `shown` at this moment, the newest first. Of several that are new, the later is the newer one. */
  sort<T extends Pick<Offer, 'key' | 'p'>>(all: readonly T[], shown: string, now: number): T[] {
    const here = new Set(all.map((o) => o.key));
    for (const [key, met] of this.#met) {
      if (here.has(key)) {
        if (met.gone !== undefined) Object.assign(met, { since: now, back: true });
        delete met.gone;
      }
      // Of what belongs to another page nobody can say that it is gone.
      else if (met.p === '' || met.p === shown) met.gone ??= now;
      if (met.gone !== undefined && now - met.gone > FORGOTTEN) this.#met.delete(key);
    }
    for (const { key, p } of all) if (!this.#met.has(key)) this.#met.set(key, { p, since: now });
    const order = [...this.#met.keys()];
    return [...all].sort((a, b) => order.indexOf(b.key) - order.indexOf(a.key));
  }

  /**
   * The same, once they are `ranked`, with what has only just come back after all that was there meanwhile. A question goes before whatever is only on offer and has been gone, or has been there for long enough to be read: it
   * will not be there for long. What will not wait itself, what is news and what somebody saves for wait for nobody.
   */
  steady<T extends Pick<Offer, 'key' | 'hasty' | 'first' | 'fresh' | 'goal' | 'asks'>>(all: readonly T[], now: number): T[] {
    const isFirst = (o: T) => o.hasty || o.first || o.goal;
    const met = (o: T) => this.#met.get(o.key)!;
    const isRead = (o: T) => now - met(o).since >= READ;
    const [asks, to] = [all.findIndex((o) => o.asks), all.findIndex((o) => !isFirst(o) && !o.fresh && (met(o).back || isRead(o)))];
    const order = to >= 0 && to < asks ? all.toSpliced(asks, 1).toSpliced(to, 0, all[asks]!) : [...all];
    const waits = (o: T) => (isFirst(o) || !met(o).back || isRead(o) ? 0 : met(o).since);
    return order.sort((a, b) => waits(a) - waits(b));
  }

  /** Those of them that nobody has been told of. */
  fresh<T extends Pick<Offer, 'key'>>(all: readonly T[]): T[] {
    return all.filter((o) => !this.#met.get(o.key)!.told);
  }

  /** The same, and from now on somebody has been told. */
  untold<T extends Pick<Offer, 'key'>>(all: readonly T[]): T[] {
    const fresh = this.fresh(all);
    for (const o of fresh) this.#met.get(o.key)!.told = true;
    return fresh;
  }
}

/** Whoever will not wait long, then those of which it is news that they can be had, then what nobody has ever seen there, what somebody saves for, the others, and then whatever cannot be had yet. */
export function ranked<T extends Pick<Offer, 'hasty' | 'first' | 'fresh' | 'goal' | 'later'>>(all: readonly T[]): T[] {
  const rank = (o: T) => (o.hasty ? -1 : o.first ? 0 : o.fresh ? 1 : o.goal ? 2 : o.later ? 4 : 3);
  return [...all].sort((a, b) => rank(a) - rank(b));
}

/**
 * What a habit takes that somebody could have, and when it would do what it does, so that nobody finds that out by having paid for it. `cards` are its when and its ifs, in words, `name` is which one it is, where there are
 * many ways to do it, and `have` how much there is, where that is too little. With little room the occasion stays, or that name, and of an if no more than that there is one, or nothing.
 */
export function forHabit({ cost, have, name, cards: [when, ...ifs] = [] }: { cost: number; have?: number | undefined; name?: string | undefined; cards?: readonly string[] }): Pick<Offer, 'note' | 'brief'> {
  const [price, all] = [`for ${cost} ennui`, have === undefined ? '' : `, and you have ${have}`];
  if (when === undefined) return { note: `${price}${all}: a habit does it, once you have said when`, brief: [`${price}: a habit, once you have said when`] };
  const at = when.replace(/^When /, 'when ');
  const whole = [at, ...ifs].join(', ');
  const short = ifs.length > 0 ? [`${at}, if …`, at] : [at];
  return name === undefined ? { note: `${price}${all}: a habit does it ${whole}`, brief: short.map((x) => `${price}: ${x}`) } : { note: `${price}${all}: “${name}”, ${whole}`, brief: [...short.map((x) => `${price}: “${name}”, ${x}`), `${price}: “${name}”`] };
}

/** What there is room for of an offer. What it is comes before what comes of it, no word is ever cut through, and how a sentence ends is said before what stands in its middle. */
export function fitted({ say, note, brief = [] }: Pick<Offer, 'say' | 'note' | 'brief'>, fits: (say: string, note: string) => boolean): { say: string; note: string } {
  if (fits(say, '')) return { say, note: [note, ...brief].find((some) => fits(say, some)) ?? ended(brief.at(-1) ?? note, (some) => fits(say, some)) };
  return { say: ended(say, (some) => fits(some, '')) || begun(say.split(' '), 1), note: '' };
}

/** What some of them are called among other things, by the first word of their key. */
const SHORT: Readonly<Record<string, string>> = { vain: 'a habit in vain', why: 'a habit to ask why', nature: 'a habit to forget', thank: 'a thank you', crowd: 'who has come', door: 'who is at the door', over: 'the end of this life', still: 'a still hand' };
/** What several of them are called: there is one for each habit. */
const MANY: Readonly<Record<string, string>> = { 'a habit in vain': 'habits in vain' };
/** What it is called in as few words as will do. */
export const shortOf = (o: Pick<Offer, 'key' | 'p' | 'say' | 'fresh'>): string => o.fresh ?? (o.key.startsWith(' ') ? SHORT[o.key.trim().split(' ')[0]!] : o.key.includes(' ? ') ? undefined : 'a habit') ?? o.say.replace(/^\p{Lu}(?=\p{Ll}| )/u, (x) => x.toLowerCase());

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
  /** The newest that has been there to be seen. */
  #seen: string | undefined;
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

  /** What is on offer, the first of them in front, each as the line on a phone calls it. */
  get rest(): { all: Offered[]; front?: string | undefined } {
    return { all: this.#all.map((o) => ({ key: o.key, name: shortOf(o), many: MANY[shortOf(o)], fresh: !!o.fresh })), front: this.#newest.hidden ? undefined : this.#all[0]?.key };
  }

  /** `all` has what is likely to be newest last. Nobody has been told of them before `tell`. While something else stands in the place of the newest it is `covered`, and among all the others. */
  show(all: readonly Offer[], shown: string, covered = false): void {
    const now = performance.now();
    this.#all = this.#met.steady(ranked(this.#met.sort(all, shown, now)), now);
    const [first] = this.#all;
    const print = JSON.stringify([first?.key, first?.say, first?.note, all.length, first?.odd, shown, covered]);
    if (print === this.#drawn) return;
    const [was, , , n, , , hid] = JSON.parse(this.#drawn || '[]') as [string?, string?, string?, number?, string?, string?, boolean?];
    this.#drawn = print;
    const focus = [this.#newest, this.#more].find((x) => x === document.activeElement);
    this.#newest.hidden = !first || covered;
    this.#newest.className = `newest ${first?.odd ?? ''}`.trim();
    this.#more.hidden = all.length < (covered ? 1 : 2);
    this.#more.textContent = covered ? `${all.length} on offer` : `${all.length - 1} more`;
    this.#fit();
    if (focus?.hidden) {
      const to = [this.#newest, this.#more].find((x) => !x.hidden);
      if (to) to.focus();
      else this.#elsewhere();
    }
    // The row is centred, so that also one more or less moves what is under a finger.
    if (first?.key !== was || covered !== !!hid || Math.min(all.length, 2) !== Math.min(n ?? 0, 2)) this.#changed = now;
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

  /** Asked for as long as they are there to be seen: what has come since is heard of, and the newest of all moves into its place. */
  tell(): void {
    const newest = this.#all[0]?.key;
    if (newest !== this.#seen && newest !== undefined && !reduced()) this.#newest.animate([{ opacity: 0, translate: '0 6px' }, {}], 600);
    this.#seen = newest;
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
