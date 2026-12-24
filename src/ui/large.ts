import type { Pastime, Tale } from '../core/types.ts';

/** What a tale weighs from which on it is large: a handful in an hour. The pastime says so by its weight, and what has faded in the telling is none any more. */
export const LARGE = 16;
/** Milliseconds without a sign of anybody after which they may have been looking elsewhere, and have not read what stood there. */
const AWAY = 45_000;

/**
 * One large line, for as long as it stands on the page. Nobody has to close it: it goes when somebody who has been there for as long as it takes to read goes on to something else.
 * Only the time counts in which it could be seen.
 */
export class Standing {
  /** Milliseconds for which it has been in sight, and until when that has been reckoned. */
  #seen = 0;
  #at: number;
  /** How long it had been in sight when somebody last came, and when they last moved. */
  #from: number | undefined;
  #moved = 0;
  readonly #long: number;
  constructor(now: number, long: number) { [this.#at, this.#long] = [now, long]; }

  /** Time goes by, up to now. */
  passes(now: number, inSight: boolean): void {
    if (inSight) this.#seen += now - this.#at;
    this.#at = now;
  }
  /** Somebody has moved. Whether they have read it, or could have so many times over. */
  stirs(now: number, times = 1): boolean {
    if (this.#from === undefined || now - this.#moved > AWAY) this.#from = this.#seen;
    this.#moved = now;
    return this.#seen - this.#from >= times * this.#long;
  }
  /** It has stood for as long as it takes to read. If nobody has moved it goes on standing, and other things are said meanwhile. */
  get rested(): boolean { return this.#seen >= this.#long; }
}

/** So many small things wait to be said at once. */
const FEW = 3;
/** What of all this goes on waiting to be said: whatever `stays` until it has been read, however much that is, and of the rest the few that are `worth` most. */
export function enough<T>(waiting: readonly T[], stays: (t: T) => boolean, worth: (t: T) => number): T[] {
  const all = [...waiting];
  for (;;) {
    const small = all.filter((t) => !stays(t));
    if (small.length <= FEW) return all;
    all.splice(all.indexOf(small.reduce((a, b) => (worth(b) < worth(a) ? b : a))), 1);
  }
}

/**
 * Which of these is said next, by `turn`, the least first, and what is not said any more after it: of one place what happened first is told first. What is `due` is said in any case, and so before whatever came
 * after it; the rest is left out once something later has been told.
 */
export function nextOf<T extends { readonly p: string }>(waiting: readonly T[], turn: (t: T) => number, due: (t: T) => boolean): { next: T; rest: T[] } | undefined {
  const turns = waiting.map(turn);
  const best = turns.indexOf(Math.min(...turns));
  if (best < 0 || turns[best] === Infinity) return undefined;
  const { p } = waiting[best]!;
  const first = waiting.findIndex((t, i) => i < best && t.p === p && due(t) && turns[i]! < Infinity);
  const at = first < 0 ? best : first;
  return { next: waiting[at]!, rest: waiting.filter((t, i) => i > at || (i < at && (t.p !== p || due(t)))) };
}

/** Whether what it tells of was there to be seen, or was asked, or was so, and is not any more. */
export function isOver({ kind, d }: Pick<Tale, 'kind' | 'd'>, { tales }: Pick<Pastime, 'tales'>, s: unknown): boolean {
  const { stays, so } = tales[kind] ?? {};
  return stays?.(s) === false || so?.(s, d) === false;
}
