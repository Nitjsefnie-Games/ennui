import type { Args, Ctx, DeedSpec, TaleData, TaleSpec } from '../core/types.ts';

/**
 * What a pastime has said, and in which words, for one that is watched for hours. Nobody hears a sentence twice within an hour of being there, nor in the morning what was
 * said in the evening: what is true of this moment alone comes before what is always true, and what was heard longest ago before the rest. Once all of it has been heard, it is only counted.
 */
type Say = (d: TaleData) => string;
/** Of its like: how many there have been, this one among them, how many days ago the last one was, by whatever the pastime calls a day, and whether anybody is there to hear it. */
interface Before { nth: number; since: number; here: boolean }
export interface Telling extends Say {
  /** Whether it is so. Without it, it always is. */
  fits?(d: TaleData, before: Before): boolean;
  /** A joke for one time in a life. */
  once?: true;
  /** What has to have been heard before it. */
  after?: Telling;
}
/** What is so of all these. A word that is not so is left out. */
export const yes = (all: Readonly<Record<string, unknown>>): TaleData => Object.fromEntries(Object.entries(all).filter(([, x]) => x).map(([key, x]) => [key, x === true ? 1 : (x as string | number)]));
export const when = (fits: NonNullable<Telling['fits']>, say: Say): Telling => Object.assign((d: TaleData) => say(d), { fits });
export const is = (key: string, value: string, say: Say): Telling => when((d) => d[key] === value, say);
export const has = (key: string, say: Say): Telling => when((d) => !!d[key], say);
/** From the so-manieth time on. */
export const from = (n: number, say: Say): Telling => when((_, { nth }) => nth >= n, say);
/** Of two people one is like that. That one comes first. */
export const either = (temper: string, say: (x: string, y: string, d: TaleData) => string): Telling =>
  when(({ ta, tb }) => ta === temper || tb === temper, (d) => (d.ta === temper ? say(String(d.a), String(d.b), d) : say(String(d.b), String(d.a), d)));
export const once = (telling: Telling): Telling => Object.assign((d: TaleData) => telling(d), { fits: telling.fits ?? (() => true), once: true as const });
/** For one time in a life, to somebody who is there and has heard this other one, of whatever kind that is. */
export const after = (first: Telling | undefined, say: Say): Telling => Object.assign(once(when((_, { here }) => here, say)), first && { after: first });
/** A story in instalments. */
export function serial(...parts: readonly Say[]): Telling[] {
  const all: Telling[] = [];
  for (const say of parts) all.push(after(all.at(-1), say));
  return all;
}

/** What the state of a pastime keeps of it: the seconds somebody has been there, and of each kind of tale how many there have been, the day of the last, and when each of its tellings was last heard. */
export interface Voice {
  company: number;
  told: Record<string, number[]>;
}
export const newVoice = (): Voice => ({ company: 0, told: {} });

/** Seconds of somebody being there before anything is said in the same words again: an hour, and as long as it may wait before it is said. */
export const HOUR = 3900;
/** And between two things of a kind: longer where there are few ways to say it, so that they are not all heard in a row. */
const gap = (ways: number) => Math.max(100, Math.min(600, HOUR / 2 / ways));
/** Seconds without anybody there after which nobody shows or says anything new: they keep it until there is somebody to show. */
export const ALONE = 30;
export const hears = (ctx: Ctx): boolean => ctx.now - ctx.here <= ALONE;
/** What is worth so much is said at once. */
const GRAVE = 12;

/** So many seconds have gone by. It is even while somebody is there, and odd for as long as nobody is, so that a night is told apart from the evening before it. */
export function attend(voice: Voice, ctx: Ctx, seconds: number): void {
  voice.company = hears(ctx) ? 2 * Math.ceil((voice.company + seconds) / 2) : voice.company | 1;
}

interface Manner<S> {
  of(s: S): Voice;
  /** The day it is, by whatever goes by there: a tide, a visit. */
  day(s: S): number;
  /** Somebody has asked for this, and has an answer although they have heard all there is. */
  answers(s: S, ctx: Ctx, w: number): boolean;
  /** What only goes along with an answer, or is to be seen on the page as well: it is left out rather than said again. */
  aside?: readonly string[];
  /** What costs a great deal: nobody hears any of it again before they have heard all that is so, however long ago that was. */
  dear?: readonly string[];
  /** Whoever a line names, for as long as it may wait: what there is to know of them at that moment (`whom`, put into its data), and whether every line that says so can be said still. No tale has to ask for it. Of one that `asks` something of its own that says for how long it is news. */
  names?: { whom(s: S, d: TaleData): string; there(s: S, whom: string, asks: boolean): boolean };
}
/** Whether a tale asks anything of its own before it is said, beside what is asked of whomever it names: of that it is known that it is so still. */
export const asksItself = ({ stays, so, help }: Pick<TaleSpec, 'stays' | 'so' | 'help'>): boolean => !!stays || !!help || (!!so && !('byName' in so));
export function tongue<S>({ of, day, answers, aside = [], dear = [], names }: Manner<S>) {
  /** All that can be told, with whether any of it is only so on some occasions, and which of them has to have been heard before each. */
  const TALES = new Map<string, { all: readonly Telling[]; many: boolean; some: boolean; dear: boolean; after: readonly (readonly [kind: string, way: number] | undefined)[] }>();
  /** Takes note of all the tales there are. One from an older save says nothing of what else was so then, and is told in words that are always true. */
  function told(tales: Readonly<Record<string, TaleSpec<S>>>): Record<string, TaleSpec<S>> {
    const kinds = Object.entries(tales).map(([kind, { say }]) => [kind, say as readonly Telling[]] as const);
    const where = (x: Telling) => { const [kind, all] = kinds.find(([, all]) => all.includes(x))!; return [kind, all.indexOf(x)] as const; };
    for (const [kind, { say, many }] of Object.entries(tales)) {
      const all = say as readonly Telling[];
      TALES.set(kind, { all, many: !!many, some: all.some((x) => x.fits), dear: dear.includes(kind), after: all.map((x) => x.after && where(x.after)) });
    }
    return Object.fromEntries(Object.entries(tales).map(([kind, spec]) => {
      const tale = named(spec);
      const all = tale.say as readonly Telling[];
      const plain = all.filter((x) => !x.fits);
      if (plain.length === all.length) return [kind, tale];
      return [kind, { ...tale, say: all.map((x, i) => (x.fits ? Object.assign((d: TaleData) => (d.nth === undefined ? plain[i % plain.length]! : x)(d), { fits: x.fits, ...(x.once && { once: true as const }) }) : x)) }];
    }));
  }

  /** The same tale, and it is over as well once whoever it names is not what they were. */
  function named(tale: TaleSpec<S>): TaleSpec<S> {
    if (!names) return tale;
    const there = (s: S, { whom }: TaleData) => !whom || names.there(s, String(whom), !!so);
    const { so } = tale;
    return { ...tale, so: so ? (s, d) => so(s, d) && there(s, d) : Object.assign((s: S, d: TaleData) => there(s, d), { byName: true as const }) };
  }

  /**
   * Tells it in words that have not been heard for a while, or has it only counted. Gives back what is needed to read it again. `more` is what else is so at this moment, and
   * is only worked out for somebody who is there: of a night it is told in general words.
   */
  function tell(s: S, ctx: Ctx, kind: string, w: number, d: TaleData = {}, about?: string | number, more?: () => TaleData): { d: TaleData; way?: number } {
    const { all, many, some, dear, after } = TALES.get(kind)!;
    const here = hears(ctx);
    const whom = here && d.whom === undefined && names?.whom(s, d);
    if (whom) Object.assign(d, { whom });
    // It has one way of being told, and is no everyday thing.
    if (all.length < 2 && !many) {
      ctx.tell(kind, w, d, about);
      return { d };
    }
    const voice = of(s);
    const heard = (voice.told[kind] ??= [0, -99]);
    while (heard.length < all.length + 2) heard.push(-1);
    const before = { nth: heard[0]! + 1, since: day(s) - heard[1]!, here };
    heard[0] = before.nth;
    heard[1] = day(s);
    // Whoever tells it has just put that together, and it is nobody else's.
    if (here && more) Object.assign(d, more());
    const now = voice.company;
    let best = -1;
    let rank = Infinity;
    let oldest = 0;
    let age = Infinity;
    let last = -1;
    // Of a night one of each kind is read, so all of a kind are told in the same words.
    const same = here ? -1 : heard.indexOf(now, 2) - 2;
    if (same >= 0 && (!all[same]!.fits || all[same]!.fits(d, before))) best = same;
    else for (let n = 0; n < all.length; n++) {
      // Whoever has been here before does not hear it in the same order.
      const i = (n + ctx.again * 5) % all.length;
      const x = all[i]!;
      const at = heard[i + 2]!;
      const first = after[i];
      if (at > last) last = at;
      if ((x.once && at >= 0) || (first && (voice.told[first[0]]?.[first[1] + 2] ?? -1) < 0) || (x.fits && !x.fits(d, before))) continue;
      if (at < age) [oldest, age] = [i, at];
      if (at >= 0 && now - at < HOUR) continue;
      const order = (!!x.fits === here ? 0 : HOUR * 1e6) + (dear && at >= 0 ? HOUR * 1e7 : 0) + at;
      if (order < rank) [best, rank] = [i, order];
    }
    // Whatever a hand has done has an answer.
    const answer = answers(s, ctx, w);
    const quiet = best < 0 ? !answer || aside.includes(kind) : !answer && here && w < GRAVE && last >= 0 && now - last < gap(all.length);
    const way = best < 0 ? oldest : best;
    if (!quiet) heard[way + 2] = now;
    if (some) (d as Record<string, string | number>).nth = before.nth;
    ctx.tell(kind, w, d, about, { way, ...(quiet && { quiet: true as const }) });
    return { d, way };
  }
  return { told, tell };
}
/** The same deeds, and it is known of each when a hand has done it: whatever a hand has done has an answer. */
export function noticed<S extends { hand: number }>(deeds: Readonly<Record<string, DeedSpec<S>>>): Record<string, DeedSpec<S>> {
  return Object.fromEntries(Object.entries(deeds).map(([key, deed]) => [key, {
    ...deed,
    act(s: S, args: Args, ctx: Ctx) {
      if (ctx.habit === 0) s.hand = ctx.now;
      return deed.act(s, args, ctx);
    },
  }]));
}
/** Whatever a hand has just done has an answer. */
export const byHand = (s: { hand: number }, ctx: Ctx): boolean => ctx.habit === 0 && s.hand === ctx.now;
