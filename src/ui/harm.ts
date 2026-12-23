import type { Game } from '../core/game.ts';
import { waitsLike } from '../core/habits.ts';
import { takers, type Taker } from '../core/harm.ts';
import type { Life, Tick } from '../core/types.ts';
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
  /** By place and lack, when it was last seen to be so, and whether it has been said for as long as that. */
  readonly #seen = new Map<string, { p: string; at: Tick; aloud: boolean }>();
  #now: Tick = 0;

  /** What there is on a page at this moment. It is said `aloud` until it is over, and then again only once the place has been well for a while: until then it is there for whoever asks. */
  now(game: Pick<Game, 'pastimes'>, life: Life, p: string): { harm: Harm; aloud: boolean } | undefined {
    // Another life begins at the beginning, and what was so in this one is no news of it.
    if (life.now < this.#now) this.#seen.clear();
    this.#now = life.now;
    const harm = harmIn(game, life, p);
    const key = `${p}.${harm?.key}`;
    for (const [other, x] of this.#seen) if (x.p === p && other !== key) x.aloud = false;
    if (!harm) return undefined;
    const old = this.#seen.get(key);
    const aloud = !old || old.aloud || life.now - old.at >= WELL;
    this.#seen.set(key, { p, at: life.now, aloud });
    return { harm, aloud };
  }
}

const COUNT = ['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

/** What it is called there: by what it waits for, which is short and is why it is good, or by its name where another one waits for the same. */
const called = (game: Game, life: Life, all: readonly Taker[], { h: x }: Taker): string =>
  (all.some((y) => y.h !== x && waitsLike(y.h, x)) ? nameIn(game, life, x) : sayWhen(game, x.when, life));

/** The sentence after what is lacking: how many had a hand in it, those that are named, by their numbers, and how many more there are. */
export function sayBrought(game: Game, life: Life, { all }: Harm): { how: string; named: { id: number; say: string }[]; more: number } {
  return {
    how: `${COUNT[all.length] ?? 'Many'} of your habits had a hand in it:`, more: Math.max(0, all.length - NAMED),
    named: all.slice(0, NAMED).map((x) => ({ id: x.h.id, say: `“${called(game, life, all, x)}”` })),
  };
}

/** What one of them did, for whoever has come to it from there. */
export const sayTaker = (life: Life, { say }: Harm, { n, last }: Taker): string =>
  `${say} This one had a hand in it${n > 1 ? ` ${n === 2 ? 'twice' : `${n} times`}` : ''}. ${n > 1 ? 'The last time, it' : 'It'} ${last.say}, ${sayTime(life.now - last.at)} ago.`;
