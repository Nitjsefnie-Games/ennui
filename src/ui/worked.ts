import type { Life, Tale, Tick, Touch, Touched } from '../core/types.ts';

/** For so many seconds a thing is taken to be what a hand is working with. */
const BUSY = 600;
/** So many things are remembered. */
const THINGS = 64;
/** What is worth less than this is the answer to a press, and nothing that anybody has worked for. */
export const EARNED = 4;
/** So much of what came of it can be read again. */
export const REMEMBERED = 12;

/** What a deed is about is spoken of as itself (“put them at the Field”). The other things that it touches were only where that was (“put Nell there”): whoever does the same there with somebody else has undone nothing. It goes by the words of `Touch.say`, so a touch on what a deed is about has to have one of these in it (docs/PASTIMES.md). */
const isAbout = ({ say }: Touch): boolean => /\b(them|their|it)\b/.test(say);

/**
 * What a hand has done something to with somebody there. What comes of that is theirs also when a habit has the last word in it: whoever has brought together three things wants to know what became of them,
 * whoever handed them over.
 */
export class Worked {
  /** When a hand last did something to each, and whether no habit has since. */
  readonly #things = new Map<string, { at: Tick; mine: boolean; scene: boolean; say: string }>();

  hand(p: string, all: readonly Touch[], at: Tick): void {
    const about = all.some(isAbout);
    for (const x of all) {
      const { what, say } = x;
      const key = `${p} ${what}`;
      this.#things.delete(key);
      this.#things.set(key, { at, mine: true, scene: about && !isAbout(x), say });
    }
    for (const key of this.#things.keys()) {
      if (this.#things.size <= THINGS) break;
      this.#things.delete(key);
    }
  }
  /** A habit has done something. Whether that was to anything a hand was still working with, which it is not any more. */
  habit(p: string, all: readonly Touch[], at: Tick): boolean {
    let any = false;
    for (const { what } of all) {
      const thing = this.#things.get(`${p} ${what}`);
      if (!thing?.mine || at < thing.at) continue;
      if (at - thing.at <= BUSY) any = true;
      thing.mine = false;
    }
    return any;
  }
  /** Whether a hand was the last to do something to it. */
  isMine(p: string, what: string): boolean { return this.#things.get(`${p} ${what}`)?.mine === true; }
  /** What a hand did to it last, as in `Touch.say`, and when. */
  last(p: string, what: string): { at: Tick; say: string } | undefined { return this.#things.get(`${p} ${what}`); }
  /** What habits have done to things that a hand was still working with, the last of each, by its number. Of what it did in that moment it is said with a name in it, where there is one: “put Orrin there”. */
  against({ hands }: Pick<Life, 'hands'>): ReadonlyMap<number, Touched> {
    const all = new Map<number, Touched>();
    for (const [key, { at, mine, scene }] of this.#things) {
      const x = mine || scene ? undefined : hands.all.findLast((y) => `${y.p} ${y.what}` === key && y.at >= at);
      if (!x || x.at - at > BUSY || (all.get(x.by)?.at ?? -1) >= x.at) continue;
      all.set(x.by, hands.all.find((y) => y.by === x.by && y.at === x.at && y.p === x.p && /[A-Z]/.test(y.say)) ?? x);
    }
    return all;
  }
  /** What a habit has done last to a thing after a hand had, if one has. */
  undone({ hands }: Pick<Life, 'hands'>, p: string, what: string): Touched | undefined {
    const thing = this.#things.get(`${p} ${what}`);
    return thing && !thing.mine ? hands.all.findLast((x) => x.p === p && x.what === what && x.at >= thing.at) : undefined;
  }
}

/** Whether these are one and the same. */
export const isSame = (a: Pick<Tale, 'at' | 'p' | 'kind'>, b: Pick<Tale, 'at' | 'p' | 'kind'>): boolean => a.at === b.at && a.kind === b.kind && a.p === b.p;

/** From these weights on a line is left standing for longer: one that somebody would be sorry to miss, and one that is grave. */
const [GOOD, GRAVE] = [5, 12];
/** Milliseconds for which a line is left standing. What somebody has worked for they read to its end, and have to look up first. */
export const readingTime = (letters: number, earned: boolean, w = 0): number => (earned ? 5000 + letters * 60 : (w >= GRAVE ? 5000 : w >= GOOD ? 3000 : 1200) + letters * 35);

/** Milliseconds after a press in which what is told on its page is what came of it: a day has to go by there before anybody knows. */
const COMES_OF = 8000;
/** Whether that is the answer to a press `ago` milliseconds, on the page `on`, for whoever is `at` one. It is said before all that is told of anywhere else, also where that has begun already. What is only talk is none. */
export const answersPress = ({ p, w }: Pick<Tale, 'p' | 'w'>, { on, at, ago }: { on: string; at: string; ago: number }): boolean => p === at && on === at && ago < COMES_OF && w >= GOOD;

/** What is said next, by how much it matters to whoever is there: what they have worked for and what came of their last press is first, and what is not said yet has none. */
export function turnOf({ large, earned, answers, help, here, grave, silent }: Record<'large' | 'earned' | 'answers' | 'help' | 'here' | 'grave' | 'silent', boolean>): number {
  return earned || answers ? -1 : large ? 0 : help ? 1 : here ? 2 : grave ? 3 : silent ? 4 : Infinity;
}

/** The one thing that is said to somebody who has not looked for a while: what they had worked for before anything else, and of that what matters most. */
export const mostOf = (all: readonly Tale[], earned: (t: Tale) => boolean): Tale | undefined => [...all].sort((a, b) => Number(earned(b)) - Number(earned(a)) || b.w - a.w)[0];

/** Milliseconds after its time for which a line can be had back with one press, and how many of them there are at most. */
const [BACK, STACK] = [12_000, 4];
/** The last lines that somebody had worked for, or that another one has cut short, for whoever looks up too late. `until` is when each had stood for as long as it takes to read. */
export class Unread<T extends { readonly until: number }> {
  #all: { line: T; until: number }[] = [];
  /** What can be had back beside a line that is said now, the last first. Whoever has read the one and goes on to the next that they have `earned` is not asked about it. */
  beside(now: number, earned: boolean): T | undefined {
    this.#all = this.#all.filter((x) => now < x.until + BACK);
    return this.#all.findLast((x) => now < x.until + (earned ? 0 : BACK))?.line;
  }
  said(line: T): void {
    this.#all = [...this.#all.filter((x) => x.line !== line), { line, until: line.until }].slice(-STACK);
  }
  /** It has been had back at this moment. Those before it can be still, beside it, as if they had only just been cut short. */
  back(line: T, now = line.until): void {
    this.#all = this.#all.filter((x) => x.line !== line).map((x) => ({ ...x, until: Math.max(x.until, now) }));
  }
  forget(): void {
    this.#all = [];
  }
}
