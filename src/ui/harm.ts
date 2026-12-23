import type { Game } from '../core/game.ts';
import { waitsLike } from '../core/habits.ts';
import { takers, type Taker } from '../core/harm.ts';
import type { Life, Tick } from '../core/types.ts';
import { h } from './dom.ts';
import { nameIn, sayTime, sayWhen } from './words.ts';

/** So many are named, and the others counted. */
const NAMED = 3;
/** Seconds for which a place has to have been without a lack before it is news again. */
const WELL = 120;

/** Something that a place lacks because of several habits, each of them good by itself. */
export interface Harm {
  p: string;
  key: string;
  /** What it is lacking at, by its name on the page. */
  what: string;
  say: string;
  all: readonly Taker[];
}

/** What several habits have brought about in a place together, if there is anything. One alone is told of where it goes wrong. */
export function harmIn(game: Pick<Game, 'pastimes'>, life: Life, p: string): Harm | undefined {
  const place = life.pastimes[p];
  for (const lack of (place && game.pastimes.get(p)?.fares?.lacks?.(place.s)) ?? []) {
    const all = takers(life, p, lack);
    if (all.length > 1) return { p, key: lack.key, what: lack.what, say: lack.say, all };
  }
  return undefined;
}

/** Remembers what has been said, so that what comes and goes is not said each time. */
export class Harms {
  readonly #went = new Map<string, Tick>();
  #last: Harm | undefined;

  /** What there is to say about a page at this moment. */
  now(game: Pick<Game, 'pastimes'>, life: Life, p: string): Harm | undefined {
    const harm = harmIn(game, life, p);
    if (this.#last?.p === p && this.#last.key !== harm?.key) this.#went.set(`${p}.${this.#last.key}`, life.now);
    const said = harm && !(this.#last?.p === p && this.#last.key === harm.key) && life.now - (this.#went.get(`${p}.${harm.key}`) ?? -WELL) < WELL;
    this.#last = said ? undefined : harm;
    return this.#last;
  }
}

const COUNT = ['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

/** What it is called there: by what it waits for, which is short and is why it is good, or by its name where another one waits for the same. */
const called = (game: Game, life: Life, all: readonly Taker[], { h: x }: Taker): string =>
  (all.some((y) => y.h !== x && waitsLike(y.h, x)) ? nameIn(game, life, x) : sayWhen(game, x.when, life));

/** The sentence, with a way to each of those that had a hand in it. */
export function sayHarm(game: Game, life: Life, { say, all }: Harm, open: (id: number) => void, rest: () => void): (HTMLElement | string)[] {
  const [some, more] = [all.slice(0, NAMED), all.length - NAMED];
  const keys = [...some.map((x) => h('button', { class: 'who-did', onclick: (e: Event) => { e.stopPropagation(); open(x.h.id); } }, `“${called(game, life, all, x)}”`)),
    ...(more > 0 ? [h('button', { class: 'who-did', onclick: (e: Event) => { e.stopPropagation(); rest(); } }, `${more} more`)] : [])];
  return [`${say} ${COUNT[all.length] ?? 'Many'} of your habits had a hand in it: `, ...keys.flatMap((key, i) => (i === 0 ? [key] : [i === keys.length - 1 ? ' and ' : ', ', key])), '.'];
}

/** What one of them did, for whoever has come to it from there. */
export const sayTaker = (life: Life, { say }: Harm, { n, last }: Taker): string =>
  `${say} This one had a hand in it${n > 1 ? ` ${n === 2 ? 'twice' : `${n} times`}` : ''}. ${n > 1 ? 'The last time, it' : 'It'} ${last.say}, ${sayTime(life.now - last.at)} ago.`;
