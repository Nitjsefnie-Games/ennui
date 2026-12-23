import { h } from './dom.ts';
import { ON_ITS_WAY } from './offers.ts';

/** What on a page is open and waits for the player. It may name what there is to do that belongs to it, one or two things by their keys, with a space between: those stay, beside the line. */
const ASKS = '[data-asks]:not([hidden], [hidden] *)';
/** Where there is room nothing has to go. */
const NARROW = '(max-width: 40rem)';
/** Milliseconds within which what changes on the page has come of a press. */
const AT_ONCE = 200;

/** Whether what does not belong to a question is folded up. Whoever has had it back keeps it for as long as something is open. */
export class Folded {
  #back = false;
  is = false;

  /** Says whether that is another thing than before. */
  look(asks: boolean, narrow: boolean): boolean {
    if (!asks) this.#back = false;
    const was = this.is;
    this.is = asks && narrow && !this.#back;
    return this.is !== was;
  }

  back(): void {
    this.#back = true;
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

/** What the one line says, of so many things of which so many have not been seen yet. */
export function sayRest(all: number, fresh: number): string {
  const what = fresh > 0 && fresh === all ? 'new' : 'other';
  return `${all === 1 ? `One ${what} thing` : `${all} ${what} things`} can wait${fresh > 0 && fresh < all ? `, ${fresh === 1 ? 'one' : fresh} of them new` : ''}`;
}

/** On a phone what is on offer and what else can be done give their room to whatever is open on the page: one line is left of them, and brings them back. */
export class Fold {
  readonly #state = new Folded();
  readonly #line = h('button', { class: 'can-wait', 'aria-expanded': 'false', hidden: true, onclick: () => { this.#state.back(); this.look(); } });
  readonly #narrow = matchMedia(NARROW);
  readonly #rows: readonly HTMLElement[];
  /** What had the focus when it was folded up. */
  #held: HTMLElement | undefined;
  /** The last press, and whether it was on something that comes and goes with a question. */
  #press = { at: -AT_ONCE, moves: false };
  #until = 0;
  /** What stays, by its keys. */
  #keeps = '';
  /** What can be done that has been there to be seen, each by its page and its key. */
  readonly #seen = new Set<string>();

  /** `rest` counts what is on offer, and what of it nobody has seen. */
  constructor(readonly root: HTMLElement, readonly stage: HTMLElement, offers: HTMLElement, readonly bar: HTMLElement, readonly rest: () => { all: number; fresh: number }) {
    this.#rows = [offers, bar];
    offers.append(this.#line);
    // Before anything else hears of it: a finger that was on its way to what was there a moment ago has pressed nothing.
    addEventListener('click', (e) => {
      const [at, on] = [performance.now(), e.target as Element];
      if (at < this.#until && e.detail > 0 && on.closest('.stage, .offers, .bar')) {
        e.stopImmediatePropagation();
        e.preventDefault();
      } else this.#press = { at, moves: !!on.closest('.offers, .bar, [data-asks]') };
    }, true);
  }

  get is(): boolean { return this.#state.is; }

  /** What can be done on this page, by its key and by a name that it has on no other. */
  #deeds(): { el: Element; key: string; name: string }[] {
    return [...this.bar.children].map((el) => {
      const key = el.querySelector('button')?.dataset.key ?? '';
      return { el, key, name: `${this.root.dataset.pastime} ${key}` };
    });
  }

  /** Asked at every frame, right after the page is drawn, so that both change at once. */
  look(): void {
    const open = this.stage.querySelector<HTMLElement>(ASKS);
    const turned = this.#state.look(open !== null, this.#narrow.matches);
    const keeps = open?.dataset.asks ?? '';
    const other = keeps !== this.#keeps;
    this.#keeps = keeps;
    for (const { key, name } of this.#deeds()) if (!this.is || isKept(keeps, key)) this.#seen.add(name);
    if (!turned) {
      if (other) this.tell();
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
    const { all, fresh } = this.rest();
    // What a page has put away for itself is not there to be pressed.
    const here = this.is ? this.#deeds().filter(({ el }) => getComputedStyle(el).display !== 'none') : [];
    // Only what nobody has seen yet comes in as new when they are back.
    for (const { el, name } of here) if (this.#seen.has(name)) el.classList.remove('new');
    this.root.classList.toggle('keeps', this.#keeps !== '');
    this.root.classList.toggle('keeps-two', this.#keeps.includes(' '));
    for (const { el, key } of here) el.classList.toggle('kept', isKept(this.#keeps, key));
    const deeds = givesWay(here, this.#keeps);
    const n = all + deeds.length;
    this.#line.hidden = !this.is || n === 0;
    const say = sayRest(n, fresh + deeds.filter(({ el }) => el.classList.contains('new')).length);
    if (this.#line.textContent !== say) this.#line.textContent = say;
  }
}
