import { h } from './dom.ts';
import { ON_ITS_WAY } from './offers.ts';

/** What on a page is open and waits for the player. It may name what there is to do that belongs to it, one or two things by their keys, with a space between: those stay, beside the line. `data-about` says which one it is, where another can come in its place. */
const ASKS = '[data-asks]:not([hidden], [hidden] *)';
/** What leads back to it on a page that puts it aside (`aside`) while somebody looks through the rest. */
const ANSWERS = '[data-answers]';
/** What else can be begun on a page, each a button of its own. Of all these, what is on offer and what can be done a phone shows one at a time: one that is `begun` first, then whoever waits for an answer and will not wait long (`data-want`), then what nobody has ever had before them (`data-new`, called by `data-name`, or an offer that is `fresh`), then one that is `called`, then what is on offer, then what can be done, then any other. */
const WAYS = '[data-ways]:not([hidden], [hidden] *)';
/** Where there is room nothing has to go. */
const NARROW = '(max-width: 40rem)';
/** Milliseconds within which what changes on the page has come of a press. */
const AT_ONCE = 200;

/** Which one stands there where nothing is asked: `way` is one of the page's own. Nothing where there is no more than one. */
export type One = 'way' | 'offer' | 'deed';
export function oneOf({ begun = 0, hasty, unseen, called, ways, offers, deeds }: { begun?: number; hasty?: One | undefined; unseen?: One | undefined; called: number; ways: number; offers: number; deeds: number }): One | undefined {
  if (ways + offers + deeds < 2) return undefined;
  if (begun > 0) return 'way';
  if (hasty ?? unseen) return hasty ?? unseen;
  return called > 0 ? 'way' : offers > 0 ? 'offer' : deeds > 0 ? 'deed' : 'way';
}

/** Whether what does not belong to a question is folded up. Whoever has had it back keeps it for as long as something is open. */
export class Folded {
  #back = false;
  #for = '';
  is = false;

  /** Says whether that is another thing than before. `what` is what is open, where something else in its place is to fold it up again. */
  look(asks: boolean, narrow: boolean, what = ''): boolean {
    if (!asks || what !== this.#for) this.#back = false;
    this.#for = what;
    const was = this.is;
    this.is = asks && narrow && !this.#back;
    return this.is !== was;
  }

  back(): void {
    this.#back = true;
  }
  /** Somebody has gone on to something else. */
  up(): void {
    this.#back = false;
  }
}

/** Until when a finger may still be on its way to what was there before the page changed. Whoever has pressed something that stays where it is has changed the page themselves, and is on the way to nothing. */
export function unsettled(now: number, press: { at: number; moves: boolean }): number {
  return now - press.at < AT_ONCE && !press.moves ? 0 : now + ON_ITS_WAY;
}

const isKept = (keeps: string, key: string): boolean => keeps.split(' ').includes(key);
/** What can be done and gives way: all but what belongs to what is open. */
export function givesWay<T extends { key: string }>(deeds: readonly T[], keeps: string): T[] {
  return deeds.filter((x) => !isKept(keeps, x.key));
}

/** Milliseconds that something new has to have stood there before it waits like all the rest, and at most so many between two looks: a page that nobody looks at shows nothing. */
export const LOOKED = 60_000;
const BLINK = 3000;

/** For how long each of what nobody has ever had before them has stood there. */
export class Stood {
  readonly #long = new Map<string, number>();
  /** So many milliseconds with these before somebody. Gives back those of them that have been seen by now. */
  passes(there: readonly string[], ms: number): string[] {
    for (const x of there) this.#long.set(x, (this.#long.get(x) ?? 0) + Math.min(BLINK, ms));
    return there.filter((x) => this.#long.get(x)! >= LOOKED);
  }
  /** Which of several that are new stands there: the one that has begun to, or else the first. The others are named meanwhile. */
  first(all: readonly string[]): string | undefined {
    return [...all].sort((a, b) => (this.#long.get(b) ?? 0) - (this.#long.get(a) ?? 0))[0];
  }
}

/** Something that is on offer: `fresh` is what nobody has ever had before them. */
export interface Offered { key: string; name: string; many?: string | undefined; fresh: boolean }
/** What can wait, by what it is called in a few words, and whether nobody has ever had it before them. */
export interface Rest { name: string; isNew: boolean; /** What several of it are called, where that is more than the name with an s: “habits in vain”. */ many?: string | undefined }
/** What the one line says of so many things, from the longest way to the shortest: whoever has the page takes the first that has room. What is new comes first and says so, and several of a name are counted. */
export function sayRest(all: number, those: readonly Rest[]): string[] {
  const names = [...new Set([...those].sort((a, b) => Number(b.isNew) - Number(a.isNew)).map((x) => x.name))].map((name) => {
    const alike = those.filter((x) => x.name === name);
    return `${alike.length > 1 ? `${alike.length} ${alike[0]!.many ?? `${name.replace(/^an? /, '')}s`}` : name}${alike.some((x) => x.isNew) ? ' (new)' : ''}`;
  });
  return [...names.map((_, i) => names.length - i).map((n) => `${all === 1 ? 'Can wait' : `${all} can wait`}: ${names.slice(0, n).join(', ')}${n < names.length ? ' …' : ''}`), all === 1 ? 'One thing can wait' : `${all} things can wait`];
}

/** On a phone what is on offer and what else can be done give their room to whatever is open on the page: one line is left of them, and brings them back. */
export class Fold {
  readonly #state = new Folded();
  readonly #line = h('button', { class: 'can-wait', 'aria-expanded': 'false', hidden: true, onclick: () => this.#back() });
  readonly #narrow = matchMedia(NARROW);
  readonly #rows: readonly HTMLElement[];
  /** What the line was last worded for. */
  #said = '';
  /** What had the focus when it was folded up. */
  #held: HTMLElement | undefined;
  /** The last press, and whether it was on something that comes and goes with a question. */
  #press = { at: -AT_ONCE, moves: false };
  #until = 0;
  /** What stays, by its keys. */
  #keeps = '';
  /** The one that stands there, where nothing is asked. */
  #one: One | undefined;
  /** Which of the page's own that is. */
  #on: HTMLElement | undefined;
  readonly #stood = new Stood();
  /** When it was last looked at what stands there. */
  #at = 0;
  /** What can be done that has been there to be seen, each by its page and its key. */
  readonly #seen = new Set<string>();

  /** `rest` says what is on offer, and what those who wait here and will not wait long want, the first of them first. `known` keeps in mind what somebody has had before them, whichever page is open. */
  constructor(readonly root: HTMLElement, readonly stage: HTMLElement, readonly offers: HTMLElement, readonly bar: HTMLElement, readonly rest: () => { all: readonly Offered[]; front?: string | undefined; hasty: readonly string[] }, readonly known: { has(name: string): boolean; add(name: string): void }) {
    this.#rows = [offers, bar];
    offers.append(this.#line);
    // Before anything else hears of it: a finger that was on its way to what was there a moment ago has pressed nothing.
    addEventListener('click', (e) => {
      const [at, on] = [performance.now(), e.target as Element];
      if (at < this.#until && e.detail > 0 && on.closest('.stage, .offers, .bar')) {
        e.stopImmediatePropagation();
        e.preventDefault();
      } else {
        const pressed = on.closest<HTMLElement>('[data-new]');
        if (pressed?.dataset.new && !this.known.has(this.#name(pressed))) this.known.add(this.#name(pressed));
        this.#press = { at, moves: !!on.closest('.offers, .bar, [data-asks]') };
        // Whoever has had everything back to choose from it has chosen.
        if (this.#one && !this.#line.contains(on)) this.#state.up();
      }
    }, true);
    // After whoever looks for what has come of a press has seen the page as it was.
    addEventListener('click', (e) => {
      if (!(e.target as Element).closest(ANSWERS)) return;
      this.#state.up();
      this.look();
      this.stage.querySelector<HTMLElement>(`:is(${ASKS}) button`)?.focus({ preventScroll: true });
    });
  }

  get is(): boolean { return this.#state.is; }
  /** Whether what is on offer can be seen. */
  get shows(): boolean { return !this.is || this.#one === 'offer'; }
  /** Whoever is led to one of these has all of them before them. */
  opens(): void {
    if (this.#one) this.#back();
  }
  #back(): void {
    this.#state.back();
    this.look();
  }

  /** What can be done on this page, by its key and by a name that it has on no other. */
  #deeds(): { el: Element; key: string; name: string }[] {
    return [...this.bar.children].map((el) => {
      const key = el.querySelector('button')?.dataset.key ?? '';
      return { el, key, name: `${this.root.dataset.pastime} ${key}` };
    });
  }

  /** Of what can be done, all but what a page has put away for itself: that is not there to be pressed. */
  #there(): { el: Element; key: string; name: string }[] {
    return this.#deeds().filter(({ el }) => getComputedStyle(el).display !== 'none');
  }
  /** What a page has of its own to begin. */
  #ways(): HTMLElement[] {
    return [...this.stage.querySelector(WAYS)?.children ?? []].filter((x): x is HTMLElement => x instanceof HTMLElement && !x.hidden && x.getAttribute('aria-pressed') !== 'true');
  }
  #name(way: HTMLElement): string { return `${this.root.dataset.pastime} ${way.dataset.new}`; }
  /** Those of them that nobody has ever had before them. */
  #unseen(ways: readonly HTMLElement[]): HTMLElement[] { return ways.filter((x) => x.dataset.new && !this.known.has(this.#name(x))); }
  /** Counts for how long what is new has stood there. Whoever has something else over the page sees none of it. */
  #looks(): void {
    const [now, was] = [performance.now(), this.#at];
    this.#at = now;
    if (document.querySelector('dialog[open]')) return;
    const { all, front } = this.rest();
    const ways = this.#unseen(this.#ways());
    const there = [...ways.filter((x) => x.checkVisibility()).map((x) => this.#name(x)), ...(this.offers.checkVisibility() && (!this.is || this.#one === 'offer') ? all.filter((x) => x.fresh && x.key === front).map((x) => x.key) : [])];
    for (const name of this.#stood.passes(there, now - was)) this.known.add(name);
  }
  /** Which of all that is there stands on the page, and that one is marked among those of the page itself. Those who live here and laugh have the room anyway, and what is the player’s own stays beside the line. */
  #first(): [one?: One | undefined, on?: HTMLElement | undefined] {
    if (!this.#narrow.matches || !this.stage.querySelector(WAYS) || this.offers.querySelector(':scope > .laughs:not([hidden])')) return [];
    const ways = this.#ways();
    const [begun, called] = ['begun', 'called'].map((is) => ways.find((x) => x.classList.contains(is)));
    const { all, front, hasty } = this.rest();
    const offer = all.find((x) => x.fresh);
    const fresh = this.#unseen(ways);
    const news = this.#stood.first([...fresh.map((x) => this.#name(x)), ...(offer ? [offer.key] : [])]);
    const way = fresh.find((x) => this.#name(x) === news);
    const unseen = way ? 'way' : news ? 'offer' : undefined;
    // Of an offer only the one in front can stand there, and whoever waits is in front.
    const [first] = hasty.flatMap((want): { way?: HTMLElement }[] => { const by = ways.find((x) => x.dataset.want?.split(' ').includes(want)); return by ? [{ way: by }] : front?.endsWith(` ? ${want}`) ? [{}] : []; });
    const one = oneOf({ begun: Number(!!begun), hasty: first && (first.way ? 'way' : 'offer'), unseen, called: Number(!!called), ways: ways.length, offers: all.length, deeds: this.#there().length });
    const on = begun ?? first?.way ?? (unseen === 'way' ? way : called) ?? ways[0];
    for (const x of ways) x.classList.toggle('first', one === 'way' && x === on);
    return [one, one === 'way' ? on : undefined];
  }

  /** Asked at every frame, right after the page is drawn, so that both change at once. */
  look(): void {
    this.#looks();
    const open = this.stage.querySelector<HTMLElement>(ASKS);
    const [one, on] = open ? [] : this.#first();
    const turned = this.#state.look(open !== null || one !== undefined, this.#narrow.matches, open ? open.dataset.about : one && 'one');
    // There is room for what is asked and its answers, or for all the rest, and never for both.
    this.root.classList.toggle('aside', open !== null && this.#narrow.matches && !this.is);
    const keeps = open?.dataset.asks ?? (one === 'deed' ? this.#there()[0]!.key : '');
    const other = keeps !== this.#keeps || one !== this.#one || on !== this.#on;
    [this.#keeps, this.#one, this.#on] = [keeps, one, on];
    for (const { key, name } of this.#deeds()) if (!this.is || isKept(keeps, key)) this.#seen.add(name);
    if (!turned) {
      if (!other) return;
      if (this.is) this.#until = unsettled(performance.now(), this.#press);
      this.tell();
      return;
    }
    const [now, had] = [performance.now(), document.activeElement as HTMLElement | null];
    this.#until = unsettled(now, this.#press);
    const inside = this.#rows.some((x) => x.contains(had));
    if (this.is) this.#held = inside ? had! : undefined;
    this.root.classList.toggle('folded', this.is);
    this.tell();
    // What stays keeps the focus as well.
    if (!inside || had!.checkVisibility()) return;
    const to = this.is ? this.#line : [this.#held, ...this.#rows.flatMap((x) => [...x.querySelectorAll('button')])].find((x) => x?.isConnected && x.checkVisibility());
    to?.focus({ preventScroll: true });
  }

  /** Says how much there is, also when something has come or gone meanwhile. */
  tell(): void {
    const { all, front, hasty } = this.rest();
    const here = this.is ? this.#there() : [];
    // Only what nobody has seen yet comes in as new when they are back.
    for (const { el, name } of here) if (this.#seen.has(name)) el.classList.remove('new');
    this.root.classList.toggle('keeps', this.#keeps !== '');
    this.root.classList.toggle('keeps-two', this.#keeps.includes(' '));
    for (const { el, key } of here) el.classList.toggle('kept', isKept(this.#keeps, key));
    const deeds = givesWay(here, this.#keeps);
    const n = all.length + deeds.length + this.#ways().length - Number(this.#one === 'way' || this.#one === 'offer');
    if (this.#one) this.root.dataset.one = this.#one;
    else delete this.root.dataset.one;
    this.#line.hidden = !this.is || n === 0;
    if (this.#line.hidden) return;
    // Whoever will not wait long goes before what is wanted now, and that before the rest.
    const waits = (key = '', wants = '') => Number(hasty.some((want) => key.endsWith(` ? ${want}`) || wants.split(' ').includes(want)));
    const ways = this.#ways().filter((x) => this.#one !== 'way' || !x.classList.contains('first')).sort((a, b) => waits('', b.dataset.want) - waits('', a.dataset.want) || Number(b.classList.contains('called')) - Number(a.classList.contains('called')));
    const rest = ({ name, many, fresh }: Offered): Rest => ({ name, many, isNew: fresh });
    const others = all.filter((x) => this.#one !== 'offer' || x.key !== front);
    const those = [...others.filter((x) => waits(x.key)).map(rest), ...ways.map((x) => ({ name: x.dataset.name ?? x.textContent!, isNew: this.#unseen([x]).length > 0 })),
      ...others.filter((x) => !waits(x.key)).map(rest),
      ...deeds.map(({ el }) => ({ name: el.querySelector('button')!.firstChild!.textContent!, isNew: false }))];
    const print = JSON.stringify([n, those, innerWidth, this.root.className]);
    if (print === this.#said) return;
    this.#said = print;
    const [line, words] = [this.#line, document.createRange()];
    /** The room under a finger is larger than the line, so it is asked of the words themselves. */
    const fits = () => {
      words.selectNodeContents(line);
      const [x, on] = [words.getBoundingClientRect(), line.getBoundingClientRect()];
      return x.top >= on.top - 1 && x.bottom <= on.bottom + 1 && x.left >= Math.max(on.left, 0) - 1 && x.right <= Math.min(on.right, innerWidth) + 1;
    };
    for (const say of sayRest(n, those)) { line.textContent = say; if (fits()) break; }
  }
}
