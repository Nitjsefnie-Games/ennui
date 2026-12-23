import { livedWith } from '../core/habits.ts';
import type { Done, Input, Life, Tale, Tick } from '../core/types.ts';

/** Seconds between two moments that are kept to begin from. The older of them is one to two of these ago. */
export const SPAN = 180;

/** Seconds that there have to be before something, for a habit to have done otherwise in them. */
const LEAD = 10;

/** A stretch of time that can be lived again: the life it began with, and what somebody who was there did in it. */
export interface Stretch {
  left: Life;
  to: Tick;
  /** All of it, and what is left of that for whoever lives it with habits of its own: of those that were written meanwhile only what they took. */
  did: readonly Done[];
  hands: readonly Done[];
}

type Noted = { input: Input; after: Tick; took?: number };

/** What was written, laid to rest or let in, and not done to anything: it is what is tried otherwise. */
const isWriting = (input: Input, was: Life, is: Life): boolean =>
  input.do !== 'pass' && (input.do !== 'deed' || (!was.deal.includes(input.p) && livedWith(was.habits) !== livedWith(is.habits)));

/** Keeps the last few minutes for as long as somebody is there. A life is never changed, so to keep one costs nothing but the room it takes. */
export class Minutes {
  #begun: { life: Life; did: Noted[] }[] = [];
  #wrongs: Tale[] = [];

  /** An input has made this life of that one. */
  note(was: Life, input: Input, is: Life): void {
    if (input.do === 'leave' || input.do === 'return' || input.do === 'end' || (input.do === 'pass' && !input.here)) return this.forget();
    const last = this.#begun.at(-1);
    if (!last || was.now - last.life.now >= SPAN) this.#begun = [...this.#begun, { life: was, did: [] }].slice(-2);
    const took = isWriting(input, was, is) ? { took: was.ennui - is.ennui } : {};
    for (const { life, did } of this.#begun) did.push({ input, after: was.now - life.now, ...took });
  }

  /** Something went wrong. */
  tell(tale: Tale): void {
    const from = this.#begun[0]?.life.now ?? tale.at;
    this.#wrongs = [...this.#wrongs.filter((t) => t.at > from), tale];
  }

  /** What went wrong in them that there is something to be asked about, since it was not there already when they began. */
  get wrongs(): Tale[] {
    const from = this.#begun[0]?.life.now ?? Infinity;
    return this.#wrongs.filter((t) => t.at >= from + LEAD);
  }

  /** How often each thing that habits wait for came up in them and was answered by none, as in `Story`. */
  unanswered({ story }: Life): Record<string, number> {
    const was = this.#begun[0]?.life.story.unanswered;
    return was ? Object.fromEntries(Object.entries(story.unanswered).map(([key, n]) => [key, n - (was[key] ?? 0)])) : {};
  }

  forget(): void {
    [this.#begun, this.#wrongs] = [[], []];
  }

  /** The longest stretch there is that ends with this life. */
  upTo(now: Life): Stretch | undefined {
    const [first] = this.#begun;
    if (!first) return undefined;
    const { life, did } = first;
    // Another object each time: what is known of a stretch is known by it, and the next one ends later.
    return {
      left: { ...life }, to: now.now, did: [...did],
      hands: did.map((x) => (x.took === undefined ? x : { cost: x.took, after: x.after })),
    };
  }
}
