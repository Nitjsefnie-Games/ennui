import { quoted } from '../core/chronicle.ts';
import type { Pastime, Tale, TaleSpec, Tick } from '../core/types.ts';
import { asksItself } from '../pastimes/tongue.ts';
import { ofWhom } from '../twists/right.ts';
import { isSame, REMEMBERED } from './worked.ts';

/** What a tale weighs from which on it is large: a handful in an hour. The pastime says so by its weight, and what has faded in the telling is none any more. */
export const LARGE = 16;
/** From here on something is part of a story, and waits as well for somebody who is on another page. */
export const STORY = 14;
/** Milliseconds without a sign of anybody after which they were looking elsewhere, and then so many of those count as looked at. Whoever presses something once a minute has been there in between. */
const [AWAY, GLANCE] = [150_000, 4000];
/** So much of the time that a line is given to be read is enough for somebody who reads fast. */
const HURRIED = 0.4;
/** Whether whoever goes on to another page after so many milliseconds of the `long` that a line is given has read it: it does not call them back. */
export const hasRead = (seen: number, long: number): boolean => seen >= HURRIED * long;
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
  #then = 0;
  #moved: number;
  readonly #long: number;
  /** `moved` is when somebody had last given a sign as it was put there. */
  constructor(now: number, long: number, moved = now) { [this.#at, this.#long, this.#moved] = [now, long, moved]; }

  /** Time goes by, up to now. */
  passes(now: number, inSight: boolean): void {
    if (inSight) this.#seen += now - this.#at;
    this.#at = now;
  }
  /** Somebody has moved, there or on a sheet that lies over it. Whether they have read it, or could have so many times over. */
  stirs(now: number, times = 1): boolean {
    const seen = this.#seen - this.#then;
    this.#read += now - this.#moved > AWAY ? Math.min(seen, GLANCE) : seen;
    [this.#then, this.#moved] = [this.#seen, now];
    return this.#read >= times * this.#long;
  }
  /** Whether they have, if they go on somewhere else now: they have had the time to, or it has been before them all along while they only watched. */
  get read(): boolean { return hasRead(this.#read, this.#long) || this.rested; }
  /** It has stood for as long as it takes to read. If nobody has moved it goes on standing, and other things are said meanwhile. */
  get rested(): boolean { return this.#seen >= this.#long; }
}

/** The large line that stands there, and those that it has taken the place of, which stand there again after it, the last one first. */
export class Stack<T extends { readonly stands: Standing }> {
  #all: T[] = [];
  get top(): T | undefined { return this.#all.at(-1); }
  get under(): T | undefined { return this.#all.at(-2); }
  /** All of them, the one that came first before the others. */
  get all(): readonly T[] { return this.#all; }

  puts(line: T): void { this.#all.push(line); }
  /** It is over. Gives back what stands there now, which nobody could see meanwhile. */
  goes(now: number): T | undefined {
    this.#all.pop();
    this.top?.stands.passes(now, false);
    return this.top;
  }
  /** Those that belong somewhere else now, or are over, are taken off, and given back, the one that came first before the others. */
  takes(which: (line: T) => boolean): T[] {
    const all = this.#all;
    this.#all = all.filter((x) => !which(x));
    return all.filter(which);
  }
  forget(): void { this.#all = []; }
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

/** So many wait on the page of one place for somebody to come, and so many of them that are only part of a story: whoever comes wants to go on there, and not to read all evening. */
const [MOST, PARTS] = [3, 1];
/** Of what is `kept` for a page those that are `worth` most, and of what is worth the same the latest. Whatever is not kept for any is no concern of this. */
export function atMost<T extends Pick<Tale, 'p'>>(waiting: readonly T[], kept: (t: T) => boolean, worth: (t: T) => number): T[] {
  const all = [...waiting];
  for (const p of new Set(waiting.filter(kept).map((t) => t.p))) for (;;) {
    const there = all.filter((t) => t.p === p && kept(t));
    if (there.length <= MOST && there.filter((t) => worth(t) < LARGE).length <= PARTS) break;
    all.splice(all.indexOf(there.reduce((a, b) => (worth(b) < worth(a) ? b : a))), 1);
  }
  return all;
}

/** What waits on the page of its place, or has waited there, and how far somebody had got with it when they went. */
export class Kept {
  readonly #all = new WeakMap<Tale, { text: string; stands: Standing } | undefined>();
  #read: readonly Tale[] = [];
  has(t: Tale): boolean { return this.#all.has(t); }
  begun(t: Tale): { text: string; stands: Standing } | undefined { return this.#all.get(t); }
  keeps(t: Tale, begun?: { text: string; stands: Standing }): void { this.#all.set(t, begun ?? this.#all.get(t)); }
  /** Somebody has read it on the page that it is of, and it calls nobody there any more, whoever tells it once more. */
  reads(t: Tale): void { if (!this.#isRead(t)) this.#read = [...this.#read, t].slice(-REMEMBERED); }
  #isRead(t: Tale): boolean { return this.#read.some((x) => isSame(x, t) && JSON.stringify(x.d) === JSON.stringify(t.d)); }
  /** Whether it is to wait: nobody is called to a page for what they have read already (`knows`). What has begun to stand there and was left has been said, and not read. */
  takes(t: Tale, knows: () => boolean): boolean {
    if (this.#isRead(t) || (!this.has(t) && knows())) return false;
    this.keeps(t);
    return true;
  }
}

/** Whether these are about one and the same somebody. */
const isAbout = (a: Pick<Tale, 'd'>, b: Pick<Tale, 'd'>): boolean => { const names = ofWhom(b.d); return ofWhom(a.d).some((x) => names.includes(x)); };

/** What is worth so much and was told in one moment with something else of its place is one story with it, and is told in the order in which it was. */
const PART = 8;
/**
 * Which of these is said next, by `turn`, the least first, and what is not said any more after it: of those that have the same turn the one that is worth most, and of several like that the first. What befell somebody first is told first,
 * if it is `due`, which is said in any case; the rest of the same place is left out once something later has been told. Only what is to be said `AT_ONCE` waits for nothing that came before it, and that is said afterwards:
 * of several like that a `STORY` goes first, and else they are told in the order in which they happened.
 */
export function nextOf<T extends Pick<Tale, 'at' | 'p' | 'w' | 'd'>>(waiting: readonly T[], turn: (t: T) => number, due: (t: T) => boolean): { next: T; rest: T[] } | undefined {
  const turns = waiting.map(turn);
  const least = Math.min(...turns);
  if (least === Infinity) return undefined;
  const once = least <= AT_ONCE;
  const worth = ({ w }: T) => (once ? Number(w >= STORY) : w);
  let at = waiting.reduce((best, t, i) => (turns[i] === least && (best < 0 || worth(t) > worth(waiting[best]!)) ? i : best), -1);
  const { p } = waiting[at]!;
  const goesFirst = (a: T, b: T) => (a.at === b.at && a.w >= PART) || (due(a) && isAbout(a, b));
  if (!once) for (let i = at - 1; i >= 0; i--) if (waiting[i]!.p === p && turns[i]! < Infinity && goesFirst(waiting[i]!, waiting[at]!)) at = i;
  return { next: waiting[at]!, rest: waiting.filter((t, i) => i > at || (i < at && (t.p !== p || due(t)))) };
}

/** Whether what it tells of was there to be seen, or was asked, or was so, and is not any more. */
export function isOver({ kind, d }: Pick<Tale, 'kind' | 'd'>, { tales }: Pick<Pastime, 'tales'>, s: unknown): boolean {
  const { stays, so } = tales[kind] ?? {};
  return stays?.(s) === false || so?.(s, d) === false;
}

/** Seconds after which something that was told is not said any more as if it had only just happened, those after which it is not said at all, and the same of what stands there until it has been read. */
const [LATE, OLD, OLDEST] = [90, 180, 600];
/** Whether so many seconds after it was told it is still worth saying. What asks something of its own first goes on being so. */
export const isStale = (age: Tick, spec: Pick<TaleSpec, 'stays' | 'so' | 'help'>, stays: boolean): boolean => age > (stays ? OLDEST : OLD) && !asksItself(spec);
/** Whether it has to be said that this was a while ago. */
export const isLate = (age: Tick, spec: Pick<TaleSpec, 'stays' | 'so' | 'help'>): boolean => age > LATE && !asksItself(spec);

/** So many words of a sentence are enough for whoever has read it. */
const FEW_WORDS = 6;
export function brief(text: string): string {
  const words = text.split(' ');
  if (words.length <= FEW_WORDS + 1) return text;
  const some = words.slice(0, FEW_WORDS).join(' ').replace(/[\s,.;:!?“”‘’]+$/, '');
  // Where somebody is cut short in the middle of what they say that ends there as well.
  return `${some} …${'”'.repeat(Math.max(0, some.split('“').length - some.split('”').length))}`;
}

/** What the Chronicle has said to be coming, in a life in which it is written beforehand. */
const isAhead = ({ p, kind }: Pick<Tale, 'p' | 'kind'>): boolean => p === 'foretold' && (kind === 'soon' || kind === 'first');
const isCrossed = ({ p, kind }: Pick<Tale, 'p' | 'kind'>): boolean => p === 'foretold' && kind === 'crossed';

/** What has been said aloud since the last night, word for word: nothing is said twice in the same words within an evening, whatever stands round them. That it was coming, that it has come and that it was crossed out is all about one sentence. */
export class Spoken {
  readonly #all = new Map<string, Tick>();
  /** The tellings that have been heard, whoever was named in them: a joke is the same one about somebody else. */
  readonly #tellings = new Map<string, Tick>();
  /** Those that were said to be coming, and of which nothing has been heard since. */
  readonly #ahead = new Map<string, Tick>();
  /** Something that was said to be coming, in whichever of its tellings: the words that somebody has read then. */
  #foreseen(tale: Tale, { say }: Pick<TaleSpec, 'say'>, text: (t: Tale) => string): string | undefined {
    return this.#ahead.size === 0 ? undefined : [text(tale), ...say.map((_, way) => text({ ...tale, way }))].find((x) => this.#ahead.has(x));
  }
  /**
   * The words for it, by which telling it is: those that it was told in, or where they have been heard already, others that are as true. A pastime that has some for one occasion only has chosen those itself, and nobody
   * else can. Nothing where all of them have been heard. What somebody has read as something that was coming is not told once more as it comes, and as it is crossed out it is only named. Of what nobody had read only that
   * is crossed out which would have been `bad`: nobody is told of a pleasure that they have missed.
   */
  fresh(tale: Tale, spec: Pick<TaleSpec, 'say'>, text: (t: Tale) => string): Tale | undefined {
    const words = String(tale.d.text);
    if (isAhead(tale)) return this.#all.has(words) ? undefined : tale;
    if (isCrossed(tale)) return this.#ahead.has(words) ? { ...tale, d: { ...tale.d, text: brief(words) } } : tale.d.bad && !this.#all.has(words) ? tale : undefined;
    if (this.#foreseen(tale, spec, text) !== undefined) return undefined;
    const ways = tale.way === undefined || spec.say.some((x) => 'fits' in x) ? [tale] : spec.say.map((_, i) => ({ ...tale, way: (tale.way! + i) % spec.say.length }));
    const anew = ways.filter((t) => !this.#all.has(text(t)));
    // One that was not heard at all, or the one that was heard longest ago.
    return anew.length < 2 ? anew[0] : anew.reduce((a, b) => (this.#heardAt(b) < this.#heardAt(a) ? b : a));
  }
  #heardAt({ p, kind, way }: Tale): Tick { return this.#tellings.get(`${p}.${kind}.${way}`) ?? -Infinity; }
  /** Whether there is nothing to say of it that they have not read. */
  knows(tale: Tale, spec: Pick<TaleSpec, 'say'>, text: (t: Tale) => string): boolean { return this.#foreseen(tale, spec, text) === undefined && this.fresh(tale, spec, text) === undefined; }
  /** It happens, and somebody has read that it would: that it has come is all there is to say, and only of something grave. */
  comes(tale: Tale, spec: Pick<TaleSpec, 'say'>, text: (t: Tale) => string): string | undefined {
    const words = this.#foreseen(tale, spec, text);
    if (words === undefined) return undefined;
    this.#ahead.delete(words);
    return quoted(`As it was written: “${brief(words)}” That is so now.`);
  }
  /** It was said, `as` it was told or in other words. */
  says(tale: Tale, text: (t: Tale) => string, now: Tick, as = tale): void {
    this.#all.set(text(as), now);
    this.#tellings.set(`${as.p}.${as.kind}.${as.way}`, now);
    if (!isAhead(tale) && !isCrossed(tale)) return;
    const words = String(tale.d.text);
    this.#all.set(words, now);
    if (isAhead(tale)) this.#ahead.set(words, now);
    else this.#ahead.delete(words);
  }
  /** Nobody was there from then on, so all that was said since can be said once more. */
  unsays(since: Tick): void { for (const all of [this.#all, this.#ahead, this.#tellings]) for (const [words, at] of all) if (at >= since) all.delete(words); }
  forget(): void { this.#all.clear(); this.#ahead.clear(); this.#tellings.clear(); }
}
