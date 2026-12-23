import { setBack } from '../core/again.ts';
import { newStory } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { waitsLike } from '../core/habits.ts';
import { takers, type Taker } from '../core/harm.ts';
import type { Habit, Life, Tick } from '../core/types.ts';
import type { Stretch } from './minutes.ts';
import { nameIn, sayTime, sayWhen } from './words.ts';

/** So many are named, and the others counted. */
const NAMED = 3;
/** Seconds for which a place has to have been without a lack before it is news again. */
const WELL = 120;

/** Something that a place lacks, and the habits that have taken from it what is missing there: whether it would be there without them is asked by `guilty`. */
export interface Harm {
  p: string;
  key: string;
  /** What it is lacking at, by its name on the page. */
  what: string;
  say: string;
  all: readonly Taker[];
}

/** What a place lacks of which habits have taken something. */
export function harmsIn(game: Pick<Game, 'pastimes'>, life: Life, p: string): Harm[] {
  const place = life.pastimes[p];
  return ((place && game.pastimes.get(p)?.fares?.lacks?.(place.s)) ?? []).map(({ key, what, say, still }) => ({ p, key, what, say, all: takers(life, p, { what, still }) })).filter(({ all }) => all.length > 0);
}

/** So many looks are taken at those minutes while they are lived, so that a page can breathe. */
const LOOKS = 12;
/** So many of those that took something are asked about, those that took most of it first. */
const ASKED = 8;
/**
 * Those among them without which it would have gone otherwise: the last minutes are lived once more without each of them, and where that changes nothing without all of them, and then
 * without as few as it takes. They are lived with the habits there are now, as if those had been there from the beginning, and where it is not lacking then nobody can say who it was. Whoever took
 * something before those minutes began cannot be asked about, and nobody is named on a guess.
 */
export function* guilty(game: Pick<Game, 'pastimes' | 'along'>, { left, to, hands }: Stretch, now: readonly Habit[], { p, key, all }: Harm): Generator<readonly Taker[], readonly Taker[]> {
  const asked = all.filter((x) => x.last.at >= left.now).slice(0, ASKED);
  const mine = setBack(left, now);
  const nextHabit = now.reduce((n, h) => Math.max(n, h.id + 1), left.nextHabit);
  function* helps(out: readonly Taker[]): Generator<readonly Taker[], boolean> {
    const habits = mine.filter((h) => !out.some((x) => x.h.id === h.id));
    const stops = Array.from({ length: LOOKS }, (_, i) => left.now + Math.floor(((to - left.now) * (i + 1)) / LOOKS));
    let s: unknown;
    for (const life of game.along({ ...left, habits, nextHabit, story: newStory(left.now) }, stops, undefined, hands)) {
      s = life.pastimes[p]?.s;
      yield [];
    }
    return !game.pastimes.get(p)!.fares!.lacks!(s).some((x) => x.key === key);
  }
  if (asked.length === 0 || (yield* helps([]))) return [];
  const alone: Taker[] = [];
  for (const x of asked) if (yield* helps([x])) alone.push(x);
  if (alone.length > 0 || asked.length < 2 || !(yield* helps(asked))) return alone;
  let few = asked;
  for (const x of asked.toReversed()) {
    const others = few.filter((y) => y !== x);
    if (others.length > 1 && (yield* helps(others))) few = others;
  }
  return few;
}

/** Remembers what has been said, so that what comes and goes is not said each time. */
export class Harms {
  /** By place and lack, when it was last seen to be so, and whether it has been said for as long as that. */
  readonly #seen = new Map<string, { p: string; at: Tick; aloud: boolean }>();
  #now: Tick = 0;
  /** Of each lack that is there, which habits have been asked about, and those that were found to have a hand in it. */
  readonly #found = new Map<string, { asked: string; ids: readonly number[] }>();
  readonly #ask: (harm: Harm, tell: (found: readonly Taker[]) => void) => void;
  /** `ask` finds out who had a hand in it, and says so later. */
  constructor(ask: (harm: Harm, tell: (found: readonly Taker[]) => void) => void) {
    this.#ask = ask;
  }

  /** What is known of those that took something, by now: nothing for as long as nobody has found out. */
  #proven(harm: Harm): Harm | undefined {
    const [key, asked] = [`${harm.p}.${harm.key}`, harm.all.map((x) => `${x.h.id} ${x.h.made} ${x.last.at}`).sort().join()];
    const known = this.#found.get(key);
    if (known?.asked !== asked) {
      const next = { asked, ids: known?.ids ?? [] };
      this.#found.set(key, next);
      this.#ask(harm, (found) => { next.ids = found.map((x) => x.h.id); });
    }
    const all = harm.all.filter((x) => this.#found.get(key)!.ids.includes(x.h.id));
    return all.length > 0 ? { ...harm, all } : undefined;
  }

  /** What there is on a page at this moment. It is said `aloud` until it is over, and then again only once the place has been well for a while: until then it is there for whoever asks. */
  now(game: Pick<Game, 'pastimes'>, life: Life, p: string): { harm: Harm; aloud: boolean } | undefined {
    // Another life begins at the beginning, and what was so in this one is no news of it.
    if (life.now < this.#now) for (const all of [this.#seen, this.#found]) all.clear();
    this.#now = life.now;
    const all = harmsIn(game, life, p);
    // Once it is over it is asked anew the next time.
    for (const other of this.#found.keys()) if (other.startsWith(`${p}.`) && !all.some((x) => other === `${p}.${x.key}`)) this.#found.delete(other);
    // Of all that is lacking the first that is anybody's doing.
    const [harm] = all.flatMap((x) => this.#proven(x) ?? []);
    const key = `${p}.${harm?.key}`;
    for (const [other, x] of this.#seen) if (x.p === p && other !== key) x.aloud = false;
    if (!harm) return undefined;
    const old = this.#seen.get(key);
    const aloud = !old || old.aloud || life.now - old.at >= WELL;
    this.#seen.set(key, { p, at: life.now, aloud });
    return { harm, aloud };
  }
}

const COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

/** What it is called there: by what it waits for, which is short and is why it is good, or by its name where another one in force waits for the same. */
const called = (game: Game, life: Life, { h: x }: Taker): string =>
  (life.habits.some((y) => y.on && y.id !== x.id && waitsLike(y, x)) ? nameIn(game, life, x) : sayWhen(game, x.when, life));

/** The sentence after what is lacking: how many had a hand in it, those that are named, by their numbers, and how many more there are. */
export function sayBrought(game: Game, life: Life, { all }: Harm): { how: string; named: { id: number; say: string }[]; more: number } {
  return {
    how: `${COUNT[all.length] ?? 'Many'} of your habits had a hand in it:`, more: Math.max(0, all.length - NAMED),
    named: all.slice(0, NAMED).map((x) => ({ id: x.h.id, say: `“${called(game, life, x)}”` })),
  };
}

/** What one of them did, for whoever has come to it from there. */
export const sayTaker = (life: Life, { say }: Harm, { n, last }: Taker): string =>
  `${say} This one had a hand in it${n > 1 ? ` ${n === 2 ? 'twice' : `${n} times`}` : ''}. ${n > 1 ? 'The last time, it' : 'It'} ${last.say}, ${sayTime(life.now - last.at)} ago.`;
