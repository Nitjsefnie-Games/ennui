import { h } from './dom.ts';
import { ON_ITS_WAY } from './offers.ts';

/** What on a page is open and waits for the player. */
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

  #name(deed: Element): string {
    return `${this.root.dataset.pastime} ${deed.querySelector('button')?.dataset.key}`;
  }

  /** Asked at every frame, right after the page is drawn, so that both change at once. */
  look(): void {
    const turned = this.#state.look(this.stage.querySelector(ASKS) !== null, this.#narrow.matches);
    if (!this.is) for (const x of this.bar.children) this.#seen.add(this.#name(x));
    if (!turned) return;
    const [now, had] = [performance.now(), document.activeElement as HTMLElement | null];
    this.#until = unsettled(now, this.#press);
    const inside = this.#rows.some((x) => x.contains(had));
    if (this.is) this.#held = inside ? had! : undefined;
    this.root.classList.toggle('folded', this.is);
    this.tell();
    if (!inside) return;
    const to = this.is ? this.#line : [this.#held, ...this.#rows.flatMap((x) => [...x.querySelectorAll('button')])].find((x) => x?.isConnected && x.checkVisibility());
    to?.focus({ preventScroll: true });
  }

  /** Says how much there is, also when something has come or gone meanwhile. */
  tell(): void {
    const { all, fresh } = this.rest();
    // What a page has put away for itself is not there to be pressed.
    const deeds = this.is ? [...this.bar.children].filter((x) => getComputedStyle(x).display !== 'none') : [];
    // Only what nobody has seen yet comes in as new when they are back.
    for (const x of deeds) if (this.#seen.has(this.#name(x))) x.classList.remove('new');
    const n = all + deeds.length;
    this.#line.hidden = !this.is || n === 0;
    const say = sayRest(n, fresh + deeds.filter((x) => x.classList.contains('new')).length);
    if (this.#line.textContent !== say) this.#line.textContent = say;
  }
}
