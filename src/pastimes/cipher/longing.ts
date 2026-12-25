import type { Ctx, SignalSpec, TaleSpec } from '../../core/types.ts';
import { PLOTS, isKind, sayKind, sayRefuses, type Ask, type Given } from './plots.ts';
import type { Coin } from './coined.ts';
import type { Cipher } from './rules.ts';
import { sayIt, the, type Idea } from './tongue.ts';
import { speak } from './voice.ts';
import { present, type Body } from './yard.ts';

/**
 * Somebody in the yard has seen what has just been made, and would like something for it. Any word that is good for that will do, and what comes of all of them together is told at the end. Whoever has been given something
 * is busy with it for a while: they do not doze off, and leave the others alone.
 */
export interface Longing {
  /** What goes on, with the words that have been given for it, and what waits for a habit beside that. */
  on: Going | null;
  habit: Going | null;
  /** The last word that a hand has made, and when, in seconds of company: what comes next may begin with it. */
  made: { w: Idea; at: number } | null;
  /** When the last of it was over. */
  over: number;
  /** All that has come to an end, the newest last. */
  ended: { plot: string; got: Idea[] }[];
  /** What each of them has, and how often it will still keep them from something. At 0 they have had enough of it, and would take anything else. */
  has: Partial<Record<Body, { w: Idea; left: number }>>;
}
export interface Going {
  plot: string;
  got: Idea[];
  /** When, in seconds of company, it was asked for or given. While `due`, what comes next has still to be said. */
  at: number;
  due: boolean;
  /** The last word that would not do, how many there were, and whether it would have done from a habit. */
  no: Idea | '';
  tries: number;
  own: boolean;
  /** How often habits have seen to it, and when they last did. */
  n: number;
  last: number;
}
export const noLonging = (): Longing => ({ on: null, habit: null, made: null, over: 0, ended: [], has: {} });

/** Seconds of company until somebody has read what a word comes to, and between two that want something. */
const [READS, RESTS] = [9, 45];
/** And after which whoever has got nothing has found something themselves. */
const LAPSES = 360;
/** And for which what a habit is wanted for is read before any riddle, once it has been said or a hand has tried it. */
const FRESH = 60;
/** Seconds between two times that a habit is heard. */
const APART = 30;
/** How often whoever has something stays awake for it, or leaves somebody alone. */
const HOLDS = 3;
/** Seconds of company without any of it after which one is told that has been told before, and so many of the last do not come again. */
const [WAITS, LATELY] = [240, 12];
/** So many of the last that came to an end can be read again. */
const KEPT = 24;

const askOf = ({ plot, got }: Pick<Going, 'plot' | 'got'>): Ask | undefined => PLOTS[plot]!.asks[got.length - 1];
const quoted = (got: readonly Idea[]): [Given, Given] => {
  const say = (i: number) => (got[i] ? sayIt(got[i]) : 'it');
  return [(i) => `“${say(i)}”`, (i) => `“${say(i).replace(/^./, (x) => x.toUpperCase())}”`];
};

/** Which of them it is that begins with this word, if any does: one that is about what the word is good for before any other, and one that has not been heard, or not for the longest time. */
function begins(s: Cipher, ctx: Ctx, w: Idea): string | undefined {
  const { ended, habit } = s.longing;
  const last = (key: string) => ended.findLastIndex((x) => x.plot === key);
  // Nobody wants anything of whom nobody has heard yet.
  const fits = Object.entries(PLOTS).filter(([, { who, opens, asks }]) => s.words.includes(who) && (!opens || isKind(w, opens)) && (!habit || !asks.some((x) => x.times))).filter(([key]) => !ended.slice(-LATELY).some((x) => x.plot === key));
  const fresh = fits.filter(([key]) => last(key) < 0);
  const own = fresh.filter(([, { opens }]) => opens);
  const some = own.length > 0 ? own : fresh.length > 0 ? fresh : fits;
  // For as long as there are some that nobody has heard one of the others only comes where nothing has for a while.
  if (some.length === 0 || (fresh.length === 0 && Object.entries(PLOTS).some(([key, { who }]) => s.words.includes(who) && last(key) < 0) && s.time - s.longing.over < WAITS)) return undefined;
  const oldest = Math.min(...some.map(([key]) => last(key)));
  const those = some.filter(([key]) => last(key) === oldest);
  return those[ctx.roll(67, those.length)]![0];
}
/** One beat of somebody looking: what is due is said. `comes` brings somebody back who has left. */
export function longs(s: Cipher, ctx: Ctx, comes: (w: Body) => void) {
  const { longing } = s;
  for (const slot of ['on', 'habit'] as const) {
    const it = longing[slot];
    if (!it) continue;
    if (!it.due) {
      if (slot === 'habit' || s.time - it.at < LAPSES) continue;
      [longing.on, longing.over] = [null, s.time];
      speak(s, ctx, 'longs-not', 5, { who: PLOTS[it.plot]!.who });
      continue;
    }
    if (s.time - it.at < READS) return;
    const { who } = PLOTS[it.plot]!;
    if (!present(s.yard, who)) comes(who);
    Object.assign(it, { due: false, at: s.time, no: '', tries: 0, own: false });
    const ask = askOf(it);
    const d = { got: it.got.join(' ') };
    if (!ask) {
      [longing[slot], longing.over] = [null, s.time];
      longing.ended = [...longing.ended, { plot: it.plot, got: it.got }].slice(-KEPT);
      ctx.first('tale', `ends-${it.plot}`);
      ctx.tell(`ends-${it.plot}`, 15, d);
      return;
    }
    ctx.first('rule', `longs-${it.plot}-${it.got.length}`);
    ctx.tell(`longs-${it.plot}-${it.got.length}`, 13, d);
    if (ask.times) [longing.habit, longing.on] = [it, null];
    return;
  }
  const { made } = longing;
  if (longing.on || !made || s.time - made.at < READS || s.time - longing.over < RESTS) return;
  longing.made = null;
  const plot = begins(s, ctx, made.w);
  if (plot) longing.on = { plot, got: [made.w], at: made.at, due: true, no: '', tries: 0, own: false, n: 0, last: -APART };
}

/** Such a word has been said, by a habit, an order or a stone and not by a hand if it was `alone`. Whoever has been waiting for the like has it now. */
export function gets(s: Cipher, ctx: Ctx, w: Idea, alone: boolean) {
  const { longing } = s;
  const { on, habit } = longing;
  for (const it of [on, habit]) {
    const ask = it && !it.due && askOf(it);
    if (!it || !ask) continue;
    const fits = isKind(w, ask.kind) && !it.got.includes(w);
    if (!fits || (ask.times && !alone)) {
      if (!alone && (it === on || fits)) Object.assign(it, { no: w, tries: it.tries + 1, own: fits, ...(ask.times && { at: s.time }) });
      if (!fits) continue;
      return;
    }
    if (ask.times) {
      if (ctx.now - it.last < APART) return;
      Object.assign(it, { n: it.n + 1, last: ctx.now });
      if (it.n < ask.times) return;
    }
    ctx.first('rule', `given-${it.plot}-${it.got.length}`);
    Object.assign(it, { got: [...it.got, w], due: true, at: s.time, no: '' });
    longing.has = { ...longing.has, [PLOTS[it.plot]!.who]: { w, left: HOLDS } };
    return;
  }
  // Whoever has had enough of what they have would take anything else.
  const who = (Object.keys(longing.has) as Body[]).find((x) => longing.has[x]!.left === 0 && longing.has[x]!.w !== w && present(s.yard, x));
  if (!who) return;
  longing.has = { ...longing.has, [who]: { w, left: HOLDS } };
  ctx.first('rule', 'takes');
  speak(s, ctx, 'takes', 3, { who, w });
}
/** Whether this is what somebody has been given just now. */
export const isGiven = ({ longing: { on, habit } }: Cipher, w: Coin): boolean => [on, habit].some((x) => !!x?.due && x.got.at(-1) === w);
/** Whether they are busy with something, and so do not do what they were going to do. */
export function busy(s: Cipher, ctx: Ctx, who: Body): boolean {
  const it = s.longing.has[who];
  if (!it || it.left === 0) return false;
  s.longing.has = { ...s.longing.has, [who]: { ...it, left: it.left - 1 } };
  if (it.left > 1) return true;
  ctx.first('signal', 'enough');
  ctx.signal('enough', who);
  speak(s, ctx, 'enough', 4, { who, w: it.w });
  return true;
}

/** Whom it is about, at the beginning of a sentence. */
export const sayWho = ({ plot }: Going): string => cap(the(PLOTS[plot]!.who));
/** Who wants what, for the page: who it is, what will do, and what came of the last word. */
export function sayLonging(s: Cipher, slot: 'on' | 'habit'): { who: string; what: string; more: string; fresh?: boolean } | undefined {
  const it = s.longing[slot];
  if (!it) return undefined;
  const { who } = PLOTS[it.plot]!;
  // Whoever has just been given something says in a moment what it is for.
  if (it.due) return it.got.length > 1 ? { who: the(who), what: '', more: `has “${sayIt(it.got.at(-1)!)}” now.` } : undefined;
  const ask = askOf(it)!;
  const no = it.no && `“${sayIt(it.no)}”`;
  const more = it.own ? `${no} would do, but it was you who said it.` : no ? sayRefuses(who, no, it.tries) : '';
  return ask.times
    ? { who: the(who), what: `${sayKind(ask.kind)}, said by a habit, ${['', 'once', 'twice', 'three times'][ask.times - it.n]}${it.n > 0 ? ' more' : ''}`, more, fresh: s.time - it.at < FRESH }
    : { who: the(who), what: sayKind(ask.kind), more: more || 'Any word that is good for that will do.' };
}
/** What each of them has in hand. */
export const sayHas = ({ longing: { has }, yard }: Cipher): string[] => (Object.keys(has) as Body[]).filter((x) => present(yard, x)).map((x) => (has[x]!.left > 0 ? `${cap(the(x))} has “${sayIt(has[x]!.w)}”, and is busy with it.` : `${cap(the(x))} has had enough of “${sayIt(has[x]!.w)}”, and would take anything else.`));
/** All that has come to an end, the newest first. */
export const sayEnds = ({ longing: { ended } }: Cipher): string[] => ended.map(({ plot, got }) => PLOTS[plot]!.ends(...quoted(got))).reverse();
/** A word that would do, among those that there are: what a habit could say. */
export function wouldDo({ longing: { habit }, coined }: Cipher): Coin | undefined {
  const ask = habit ? askOf(habit) : undefined;
  return ask && coined.tried.findLast((w) => isKind(w, ask.kind) && !habit!.got.includes(w as Idea));
}
/** Of what kind the word has to be that somebody waits for, for whoever plays by rule. */
export function wants({ longing: { on } }: Cipher): { ask: Ask; got: readonly Idea[] } | undefined {
  const ask = on && !on.due ? askOf(on) : undefined;
  return ask && { ask, got: on!.got };
}

const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
const gotOf = (got: unknown): Idea[] => (got ? (String(got).split(' ') as Idea[]) : []);
export const longingSignals: Readonly<Record<string, SignalSpec<Cipher>>> = {
  enough: { say: 'somebody has had enough of what they were given', quiet: true, shows: ['hollow'] },
};
export const longingTales: Readonly<Record<string, TaleSpec<Cipher>>> = {
  // Each has a name of its own, since the same thing is worth less each time that it is told, and no two of them are the same.
  ...Object.fromEntries(Object.entries(PLOTS).flatMap(([plot, { asks, ends }]): [string, TaleSpec<Cipher>][] => [
    ...asks.map(({ say }, i): [string, TaleSpec<Cipher>] => [`longs-${plot}-${i + 1}`, {
      so: ({ longing: { on, habit } }, { got }) => [on, habit].some((x) => !!x && x.plot === plot && x.got.join(' ') === got), say: [({ got }) => say(...quoted(gotOf(got)))],
    }]),
    [`ends-${plot}`, { say: [({ got }) => ends(...quoted(gotOf(got)))] }],
  ])),
  'longs-not': { many: 'who found something themselves', say: [
    ({ who }) => `${cap(the((who ?? '') as Body))} has found something by now, and does not say what. It has not been far away.`,
    ({ who }) => `It is not so important any more, says ${the((who ?? '') as Body)}. It was only an idea.`,
    ({ who }) => `${cap(the((who ?? '') as Body))} has stopped waiting. One gets used to doing without, it says, and looks to see whether anybody has heard.`,
  ] },
  takes: { many: 'things that somebody was given', say: [
    ({ who, w }) => `${cap(the((who ?? '') as Body))} has taken “${w ? sayIt(w as Idea) : 'it'}”, and is busy.`,
  ] },
  enough: { many: 'things that somebody had enough of', say: [
    ({ who, w }) => `${cap(the((who ?? '') as Body))} has had enough of “${w ? sayIt(w as Idea) : 'it'}”. Is there anything else?`,
    ({ who, w }) => `“${w ? cap(sayIt(w as Idea)) : 'That'}” lies there. ${cap(the((who ?? '') as Body))} has looked at it from every side, and looks round for something new.`,
    ({ who, w }) => `${cap(the((who ?? '') as Body))} was busy with “${w ? sayIt(w as Idea) : 'it'}” until just now. It has given it back, a little bent.`,
  ] },
};
