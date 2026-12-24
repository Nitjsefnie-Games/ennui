import type { Pastime, Tale, TaleSpec, Tick } from '../core/types.ts';

/** What a tale weighs from which on it is large: a handful in an hour. The pastime says so by its weight, and what has faded in the telling is none any more. */
export const LARGE = 16;
/** Milliseconds without a sign of anybody after which they may have been looking elsewhere, and then so many of those count as looked at: whoever gives a sign once a minute has read it in the end. */
const [AWAY, GLANCE] = [45_000, 4000];
/** The turn of what is said before everything else: what a press has brought about, and how something has ended that the player took part in. */
export const AT_ONCE = -2;

/**
 * One large line, for as long as it stands on the page. Nobody has to close it: it goes when somebody who has been there for as long as it takes to read goes on to something else.
 * Only the time counts in which it could be seen.
 */
export class Standing {
  /** Milliseconds for which it has been in sight, and until when that has been reckoned. */
  #seen = 0;
  #at: number;
  /** For how much of that somebody was there, how long it had been in sight when they last moved, and when that was. */
  #read = 0;
  #then: number | undefined;
  #moved = 0;
  readonly #long: number;
  constructor(now: number, long: number) { [this.#at, this.#long] = [now, long]; }

  /** Time goes by, up to now. */
  passes(now: number, inSight: boolean): void {
    if (inSight) this.#seen += now - this.#at;
    this.#at = now;
  }
  /** Somebody has moved, there or on a sheet that lies over it. Whether they have read it, or could have so many times over. */
  stirs(now: number, times = 1): boolean {
    const seen = this.#seen - (this.#then ?? this.#seen);
    this.#read += now - this.#moved > AWAY ? Math.min(seen, GLANCE) : seen;
    [this.#then, this.#moved] = [this.#seen, now];
    return this.#read >= times * this.#long;
  }
  /** It has stood for as long as it takes to read. If nobody has moved it goes on standing, and other things are said meanwhile. */
  get rested(): boolean { return this.#seen >= this.#long; }
}

/** The large line that stands there, and one that it has taken the place of, which stands there again after it. */
export class Stack<T extends { readonly stands: Standing }> {
  top: T | undefined;
  under: T | undefined;

  puts(line: T): void {
    if (this.top) this.under = this.top;
    this.top = line;
  }
  /** It is over. Gives back what stands there now, which nobody could see meanwhile. */
  goes(now: number): T | undefined {
    [this.top, this.under] = [this.under, undefined];
    this.top?.stands.passes(now, false);
    return this.top;
  }
  forget(): void { this.top = this.under = undefined; }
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
 * after it; the rest is left out once something later has been told. Only what is to be said `AT_ONCE` waits for nothing that came before it, and that is said afterwards.
 */
export function nextOf<T extends { readonly p: string }>(waiting: readonly T[], turn: (t: T) => number, due: (t: T) => boolean): { next: T; rest: T[] } | undefined {
  const turns = waiting.map(turn);
  const best = turns.indexOf(Math.min(...turns));
  if (best < 0 || turns[best] === Infinity) return undefined;
  const { p } = waiting[best]!;
  const first = turns[best]! <= AT_ONCE ? -1 : waiting.findIndex((t, i) => i < best && t.p === p && due(t) && turns[i]! < Infinity);
  const at = first < 0 ? best : first;
  return { next: waiting[at]!, rest: waiting.filter((t, i) => i > at || (i < at && (t.p !== p || due(t)))) };
}

/** Whether what it tells of was there to be seen, or was asked, or was so, and is not any more. */
export function isOver({ kind, d }: Pick<Tale, 'kind' | 'd'>, { tales }: Pick<Pastime, 'tales'>, s: unknown): boolean {
  const { stays, so } = tales[kind] ?? {};
  return stays?.(s) === false || so?.(s, d) === false;
}

/** What has been said aloud since the last night, word for word: nothing is said twice in the same words within an evening. */
export class Spoken {
  readonly #all = new Map<string, Tick>();
  /**
   * The words for it, by which telling it is: those that it was told in, or where they have been heard already, others that are as true. A pastime that has some for one occasion only has chosen those itself, and nobody
   * else can. Nothing where all of them have been heard.
   */
  fresh(tale: Tale, { say }: Pick<TaleSpec, 'say'>, text: (t: Tale) => string): Tale | undefined {
    const ways = tale.way === undefined || say.some((x) => 'fits' in x) ? [tale] : say.map((_, i) => ({ ...tale, way: (tale.way! + i) % say.length }));
    return ways.find((t) => !this.#all.has(`${t.p} ${text(t)}`));
  }
  says(tale: Tale, text: (t: Tale) => string, now: Tick): void { this.#all.set(`${tale.p} ${text(tale)}`, now); }
  /** Nobody was there from then on, so all that was said since can be said once more. */
  unsays(since: Tick): void { for (const [words, at] of this.#all) if (at >= since) this.#all.delete(words); }
  forget(): void { this.#all.clear(); }
}
