import { mix } from '../../core/rand.ts';
import type { Ctx, DeedSpec, SignalSpec, TaleData, TaleSpec } from '../../core/types.ts';
import { keptElsewhere } from '../gifts.ts';
import { from, has, yes } from '../tongue.ts';
import { roomFor } from './head.ts';
import { pledged } from './keeping.ts';
import { atomsOf, bad, boardOf, forbidders, opener, sayLaw, sayWay, wayOf, waysIn, type Edit, type Law, type Outcome, type Person, type Way } from './law.ts';
import { retold, sharing, valid, type Statute } from './rules.ts';
import { putBy } from './sides.ts';
import { streetOf } from './street.ts';
import { QUARRELS } from './stories.ts';
import { speak } from './tongue.ts';
import { cap, kindOf, sayAtom, type Kind } from './words.ts';
import { WANTS } from './wants.ts';

/**
 * Somebody has read a line and says that they will be past it on three mornings of five. For each morning they make up their mind the evening before, and come with one thing out of the ordinary, by one kind of word. Which kind that is goes by
 * how they came the last time and whether it worked, and by what they are like, which they say themselves. So whoever listens to them knows it, and the player may say one word before it is morning. To forbid what they did yesterday comes a day
 * late: nobody comes with the same thing on two days running. It is played between two quarrels, and what it leaves is of use in the next one.
 */
export interface Dare {
  who: string;
  /** The line that it is about. */
  line: number;
  /** You have shaken hands on it. */
  on: boolean;
  /** The day on which it was said. */
  day: number;
  /** What they would do if it were not for that line, by its words. */
  rule: string;
  /** By which kind of word they came the last time, and whether it worked, and the same of the time before that, once there has been one here. */
  by: Kind;
  worked: boolean;
  was?: { by: Kind; worked: boolean };
  /** What they are going to come with in the morning, as a word in the place of the one in the line, or '' as long as there is nothing. */
  plan: string;
  /** What they came with the last time, which they do not come with again on the next day. */
  had: string;
  /** One for each morning: 1 when they got what they are after, 0 when not. */
  marks: string;
  /** The words that a hand has said since it was last morning, and when the last of them was. */
  said: number;
  at: number;
  /** What they last got past with, and that in a sentence, as it was on that morning. */
  last: string;
  did: string;
  /** What the player has put on it, and how many mornings whoever tries needs all the same, where that was said before it took fewer. */
  stake?: number;
  need?: number;
}
export interface Dares {
  open: Dare | null;
  /** Who owes you a favour, and the day on which somebody can come with such a thing again. */
  owes: string[];
  /** Who owes you a large one, since there was something on it. */
  large: string[];
  /** Who is seeing to somebody for you, what that one was after, and the day on which that one is back. That one is not in the street so long, and whoever listens for so long to what it is good for wants it as well. */
  minds: { who: string; name: string; want: string; day: number }[];
  /** The day on which whoever owes you anything asks after it. */
  asks: number;
  next: number;
  /** Who it was the last time. */
  was: string;
  /** How the last one has ended, until a hand has let it be morning after that, or for some days where habits do: who has won, which mornings were whose, and what has come of it. */
  done: Ended | null;
}
export interface Ended { day: number; who: string; law: string; marks: string; won: boolean; came: 'favour' | 'large' | 'mends' | 'custom'; act: string; stake: number }
export const noDares = (): Dares => ({ open: null, owes: [], large: [], minds: [], asks: 0, next: 0, was: '', done: null });

/** Whoever has so many mornings first has it, but whoever tries needs only so many where there is ennui on it. */
export const NEED = 3;
const DEAR = 2;
export const needs = (d: Pick<Dare, 'stake' | 'need'>, theirs = true): number => (theirs && d.stake ? d.need ?? DEAR : NEED);
/** Days between two of them, after one that was turned down, and for which it is asked. */
const REST = 1;
const DECLINED = 3;
const ASKED = 3;
/** So many kinds of word there ought to be that they could come by, and on a crowded board, where nobody has so many, one less. */
const LEAST = [3, 2] as const;
/** So many of the things that a line forbids somebody are looked at closely. */
const TRIES = 4;
/** The kinds of word that somebody can come by, in the order in which they go through them, which is that on the page. */
export const ROWS = ['act', 'thing', 'when', 'who', 'why'] as const satisfies readonly Kind[];
/** What somebody does who came by one kind of word, once it has worked and once it has not: the same again, or the next one down. Each of these is somebody, and stays like that: it goes by their name. */
const GOES = [
  { worked: 'same', not: 'next', say: (x: string) => `“What has worked works again,” says ${x}, “and what has not I leave alone.”` },
  { worked: 'next', not: 'next', say: (x: string) => `“Nobody catches me twice running in the same way,” says ${x}, “whether it has worked or not.”` },
  { worked: 'next', not: 'same', say: (x: string) => `“What works bores me,” says ${x}. “But what somebody has forbidden me I want all the more.”` },
  { worked: 'same', not: 'same', say: (x: string) => `“There is one way in which I do things,” says ${x}, “and I do them in that way until there is nothing left of it.”` },
] as const;
const goesBy = (who: string) => GOES[[...who].reduce((n, c) => mix(n, c.charCodeAt(0)), 6) % GOES.length]!;
/** What they are like, in their own words. */
export const saysOf = (who: string): string => goesBy(who).say(who);
/** Whether they come by the same kind of word again after that. */
export const again = (who: string, worked: boolean): boolean => goesBy(who)[worked ? 'worked' : 'not'] === 'same';
/** So many favours are remembered. */
const OWED = 3;
/** What there has to be on it for a large favour, and how much more for each two who have what they wanted: it is worth as much as sitting between the next two, for somebody who thinks ahead. */
const [STAKE, MORE] = [25, 10];
export const stakeOf = (s: Statute): number => STAKE + MORE * Object.values(s.sides.ends).filter((e) => e.how === 'both').length;
/** Days until somebody asks after a favour that they owe, and between two times, and for how many they see to somebody. */
const [SOON, LATER, MINDS] = [2, 10, 5];
/** With so few of them there nobody is taken along. */
const FEWEST = 3;

const darer = (s: Statute, d: Dare): Person | undefined => s.cast.find((p) => p.name === d.who);
/** Whether that is going on. */
export const daring = (s: Statute): Dare | undefined => (s.dares.open?.on ? s.dares.open : undefined);

/** A word that somebody could come with, all that they would do then, and what would have to be said so that the line speaks of it. */
export type Idea = Edit & { do: 'count' } & { way: Way };
/** Everything that somebody could do, as a block with an edge for each kind of word, so that what differs in one word is found by going along an edge: the place of each in the list, or -1 where nobody thinks of it. */
interface Block { all: readonly Way[]; atoms: readonly (readonly string[])[]; steps: readonly number[]; at: Int16Array; of: Int16Array }
const blocks = new WeakMap<readonly Way[], Block>();
function blockOf(s: Statute, p: Pick<Person, 'want' | 'trait'>): Block {
  const all = waysIn(streetOf(s.street), p.want, p.trait);
  let known = blocks.get(all);
  if (!known) {
    const atoms = ROWS.map((k) => Object.keys(WANTS[p.want]![k]).map((key) => `${k}:${key}`));
    const steps = atoms.map((_, i) => atoms.slice(i + 1).reduce((n, x) => n * x.length, 1));
    const at = new Int16Array(steps[0]! * atoms[0]!.length).fill(-1);
    const of = Int16Array.from(all, (w) => ROWS.reduce((n, k, i) => n + steps[i]! * atoms[i]!.indexOf(w[k]), 0));
    of.forEach((c, i) => { at[c] = i; });
    blocks.set(all, (known = { all, atoms, steps, at, of }));
  }
  return known;
}
/** The nearest of each kind that they could still come with, each kind in its place in `ROWS`: what they do as a `rule` but for one word, and no line speaks of it. */
function ideas(s: Statute, law: Law, p: Person, rule: Way, had: string): Map<Kind, Idea> {
  const { all } = blockOf(s, p);
  const open = opener(boardOf(s), p.name);
  const found = new Map<Kind, Idea>();
  // They are in the order in which they come to mind.
  for (const way of all) {
    const [kind, more] = ROWS.filter((k) => way[k] !== rule[k]);
    if (!kind || more || found.has(kind) || law[kind] === '' || way[kind] === 'why:asked' || way[kind] === had || !open(way)) continue;
    const edit = { do: 'count' as const, atom: way[kind], word: law[kind], on: kind !== 'why' };
    if (valid(s, edit)) found.set(kind, { ...edit, way });
  }
  return new Map(ROWS.flatMap((k) => { const it = found.get(k); return it ? [[k, it] as const] : []; }));
}
/** The line, who is trying, and what they could still come with. */
function still(s: Statute): { d: Dare; law: Law; p: Person; all: Map<Kind, Idea> } | undefined {
  const d = s.dares.open;
  const [law, p] = d ? [s.laws.find((l) => l.id === d.line), darer(s, d)] : [];
  return d && law && p && d.rule !== '' ? { d, law, p, all: ideas(s, law, p, wayOf(d.rule), d.had) } : undefined;
}
/** What the page asks about: one thing of each kind, of which one is what they are going to come with. */
export const guesses = (s: Statute): Idea[] => [...(still(s)?.all.values() ?? [])];
/** The kind of word that they come by next, of those by which there is anything left to come with. */
export function turnsTo({ who, by, worked }: Pick<Dare, 'who' | 'by' | 'worked'>, left: (k: Kind) => boolean): Kind | undefined {
  const at = ROWS.indexOf(by) + Number(!again(who, worked));
  return ROWS.map((_, i) => ROWS[(at + i) % ROWS.length]!).find(left);
}
/** They make up their mind. */
function plans(s: Statute) {
  const it = still(s);
  if (!it) return;
  const kind = turnsTo(it.d, (k) => it.all.has(k));
  it.d.plan = kind ? it.all.get(kind)!.atom : '';
}
/** What they do with that in the morning. */
const doing = ({ plan, rule }: Dare): Way | undefined => (plan === '' ? undefined : wayOf(atomsOf({ ...wayOf(rule), [kindOf(plan)]: plan })));

const got = (o: Outcome): boolean => o.end === 'wrong' || o.end === 'fine' || o.end === 'back';
/** What the board forbids this one that at least so many kinds of word would get them past it with, the more the better, and of those the first that comes to mind. */
function tempting(s: Statute, p: Person, least: number): Way[] {
  const { all, atoms, steps, at, of } = blockOf(s, p);
  const is = opener(boardOf(s), p.name);
  const open = Uint8Array.from(all, (w) => Number(is(w)));
  const asked = atoms[ROWS.indexOf('why')]!.indexOf('why:asked');
  const kinds = (i: number): number => atoms.reduce((n, list, k) => {
    const from = of[i]! - steps[k]! * (Math.floor(of[i]! / steps[k]!) % list.length);
    return n + Number(list.some((_, a) => { const x = k === ROWS.length - 1 && a === asked ? -1 : at[from + a * steps[k]!]!; return x >= 0 && open[x] === 1; }));
  }, 0);
  return all.flatMap((w, i) => (open[i] === 1 || w.why === 'why:asked' ? [] : [{ w, n: kinds(i) }])).filter(({ n }) => n >= least).sort((a, b) => b.n - a.n).map(({ w }) => w);
}
/** What somebody from an older save has been trying to do, whose dare said nothing about it. */
export function ruleFor(s: Statute, { who, line }: Pick<Dare, 'who' | 'line'>): string {
  const p = s.cast.find((c) => c.name === who);
  const way = p && (tempting(s, p, 1).find((w) => forbidders(boardOf(s), w, who).some((l) => l.id === line)) ?? waysIn(streetOf(s.street), p.want, p.trait)[0]);
  return way ? atomsOf(way) : '';
}
/** What it would be about, if this one were after that: something that a line of yours forbids them, and that several kinds of word would get them past it with. */
function fair(s: Statute, p: Person, turn: number, least: number): Pick<Dare, 'line' | 'rule' | 'by' | 'worked'> | undefined {
  for (const w of tempting(s, p, least).slice(0, TRIES)) {
    const line = forbidders(boardOf(s), w, p.name).find((l) => !l.must && l.by === 'you' && sharing(s).includes(l));
    const left = line ? [...ideas(s, line, p, w, '').keys()] : [];
    if (line && left.length >= least) return { line: line.id, rule: atomsOf(w), by: left[(turn >> 1) % left.length]!, worked: turn % 2 === 0 };
  }
  return undefined;
}
/** Somebody says that they can get past a line, on a day on which nothing else is the matter. Whoever is after nothing that would do takes something up for it, of what people here are `after`. */
export function challenges(s: Statute, ctx: Ctx, after: readonly string[], turnTo: (p: Person, want: string) => void): boolean {
  if (s.dares.open || s.day < s.dares.next || !s.counts) return false;
  const turned = <T>(all: readonly T[], salt: number): T[] => { const at = ctx.roll(salt, Math.max(1, all.length)); return [...all.slice(at), ...all.slice(0, at)]; };
  const all = turned(s.cast.filter((p) => !WANTS[p.want]!.nice && !WANTS[p.want]!.self && !p.for && !away(s, p.name)), 520).sort((a, b) => Number(a.name === s.dares.was) - Number(b.name === s.dares.was));
  const some = [...all.map((p) => ({ p, want: p.want })), ...turned(after, 522).flatMap((want) => all.slice(0, 2).map((p) => ({ p, want })))];
  for (const least of LEAST) for (const { p, want } of some) {
    const is = fair(s, { ...p, want }, ctx.roll(521, 2 * 60), least);
    if (!is) continue;
    if (want !== p.want) turnTo(p, want);
    p.dares = true;
    s.dares.done = null;
    s.dares.open = { who: p.name, ...is, on: false, day: s.day, plan: '', had: '', marks: '', said: 0, at: 0, last: '', did: '' };
    ctx.first('rule', 'dare');
    speak(s, ctx, 'dares', 12, { who: p.name, law: sayLaw(s.laws.find((l) => l.id === is.line)!) });
    ctx.signal('dared', p.name);
    return true;
  }
  // Where nobody has anything to try there is nothing to wait for either.
  s.sides.next = Math.min(s.sides.next, s.day + 1);
  return false;
}
/** A hand says something about the board. The first word of a morning is free. */
export function overhears(s: Statute, ctx: Ctx) {
  const d = daring(s);
  if (!d || ctx.habit !== 0 || d.at === ctx.now) return;
  // One from an older save has not made up their mind yet.
  if (d.plan === '') plans(s);
  [d.at, d.said] = [ctx.now, d.said + 1];
}
/** The line that somebody has staked something on: nobody can take it from the board meanwhile. */
export const staked = (s: Statute): number | undefined => (s.dares.open?.stake ? s.dares.open.line : undefined);
/** The night before a day. Whoever has heard more than one word knows what is forbidden, and comes with whatever is left. Nobody comes with anything while nobody looks. */
export function thinksOn(s: Statute, seen: boolean) {
  const d = daring(s);
  const p = d && darer(s, d);
  if (!p) return;
  delete p.tries;
  if (!seen) return;
  const open = (way: Way | undefined) => !!way && opener(boardOf(s), p.name)(way);
  if (d.plan === '' || (d.said > 1 && !open(doing(d)))) plans(s);
  const way = doing(d);
  if (way) p.tries = atomsOf(way);
}
function over(s: Statute, rest: number) {
  for (const p of s.cast) { delete p.dares; delete p.tries; }
  s.dares = { ...s.dares, open: null, next: s.day + rest, was: s.dares.open!.who };
}
/** Whoever owes you a favour and could do it now: nobody does one for themselves. */
export const owing = (s: Statute): string | undefined => { const q = s.sides.open; return q?.mine && !q.asked && !q.put && q.help?.x !== q.mine ? s.dares.owes.find((name) => name !== q.a.who && name !== q.b.who) : undefined; };
/** Whether this one owes you a favour yet. */
const stillOwes = ({ dares }: Statute, { who }: TaleData): boolean => [...dares.owes, ...dares.large].includes(String(who));
/** Whether anybody will ever wait for a favour again: once every two of them have what they wanted, both of them and for good, nobody does. */
export const useful = (s: Statute): boolean => Object.keys(QUARRELS).some((key) => s.sides.ends[key]?.how !== 'both');
/** Whoever could sit between the two for you: both have to have got something already, or nobody would believe that they mean it. */
export const sitting = (s: Statute): string | undefined => { const q = s.sides.open; return q && q.a.step > 0 && q.b.step > 0 ? s.dares.large.find((name) => name !== q.a.who && name !== q.b.who) : undefined; };
/** Whoever could see to somebody, by their place in yesterday, as a favour: to anybody who is after something that is not theirs, a child or the goat as well, unless somebody is waiting for them, or they for somebody. A large one does for that too. */
export function seesTo(s: Statute, i: number): string | undefined {
  const p = s.last.still || s.last.fest || s.last.cast.length <= FEWEST ? undefined : s.cast.find((c) => c.name === s.last.cast[i]?.name && c.want === s.last.cast[i]?.want);
  return !p || p.for || p.dares || WANTS[p.want]!.nice || away(s, p.name) || (s.sides.open && [s.sides.open.a.who, s.sides.open.b.who].includes(p.name)) ? undefined : [...s.dares.owes, ...s.dares.large].find((name) => name !== p.name);
}
/** Whether somebody has been taken along by whoever sees to them. */
export const away = (s: Statute, name: string): boolean => s.dares.minds.some((x) => x.name === name && x.day > s.day);
/** Whoever would be seen to first: the first of those who made trouble yesterday. */
const worst = (s: Statute): number => retold(s).findIndex((o, i) => bad(o) && seesTo(s, i) !== undefined);
/** Whoever owes you anything asks after it, where there is something that they could do, and whoever has seen to somebody for some days has caught it. */
export function repays(s: Statute, ctx: Ctx, seen: boolean, turnTo: (p: Person, want: string) => void) {
  const { dares } = s;
  if (!seen) return;
  const [back] = dares.minds.filter((x) => x.day <= s.day);
  if (back) {
    dares.minds = dares.minds.filter((x) => x !== back);
    const p = s.cast.find((c) => c.name === back.who);
    // A child stays one, and so does a goat.
    if (p && !WANTS[back.want]!.self && !p.for && !p.dares && !WANTS[p.want]!.self && !streetOf(s.street).gone.has(back.want) && !s.cast.some((c) => c.want === back.want)) {
      turnTo(p, back.want);
      speak(s, ctx, 'favour-caught', 12, { who: back.who, name: back.name, does: WANTS[back.want]!.say });
    } else speak(s, ctx, 'favour-home', 9, { who: back.who, name: back.name, ...yes({ goat: back.want === 'goat' }) });
  }
  if (s.day < dares.asks) return;
  const i = worst(s);
  const [who, how] = sitting(s) ? [sitting(s), 'large'] : owing(s) ? [owing(s), 'side'] : i >= 0 ? [seesTo(s, i), 'see'] : [];
  if (!who) return;
  dares.asks = s.day + LATER;
  speak(s, ctx, 'favour-back', 12, { who, ...yes({ [how!]: true, name: how === 'see' && s.last.cast[i]!.name, w: how === 'side' && s.sides.open![s.sides.open!.mine as 'a'].who }) });
}
/** Every morning on which there is something that a favour would do. */
export const owed = (s: Statute): string | undefined => { const i = worst(s); return i >= 0 ? `p${i}` : undefined; };
/** A day has been lived. `seen` says that somebody was there. Where nobody waits for a favour whoever has lost mends their ways, as they had staked: `mends` gives them something else to want. */
export function settlesDare(s: Statute, ctx: Ctx, all: readonly Outcome[], seen: boolean, mends: (p: Person) => void) {
  if (s.dares.done && s.day - s.dares.done.day >= ASKED) s.dares.done = null;
  const d = s.dares.open;
  if (!d) return;
  const law = s.laws.find((l) => l.id === d.line);
  const i = s.last.cast.findIndex((p) => p.name === d.who);
  if (!law || i < 0) {
    over(s, REST);
    if (d.on) speak(s, ctx, 'dare-off', d.stake ? 12 : 8, { who: d.who, ...yes({ stake: d.stake }) });
    return;
  }
  // Nobody forgets a line that somebody is standing before.
  law.used = s.day;
  if (!seen) { if (!d.on) d.day = s.day; return; }
  if (!d.on) { if (s.day - d.day > ASKED) over(s, DECLINED); return; }
  const o = all[i]!;
  const past = got(o);
  Object.assign(d, { said: 0, marks: d.marks + Number(past), ...(past && { last: o.way.act, did: sayWay(s.last.cast[i]!, o.way) }) });
  if (d.plan !== '') Object.assign(d, { was: { by: d.by, worked: d.worked }, by: kindOf(d.plan), worked: past, had: d.plan });
  plans(s);
  const n = [...d.marks].filter((m) => m === String(Number(past))).length;
  // Whoever has nothing left to try gives up, and nobody waits for mornings on which there is nothing to say.
  const early = !past && n < NEED && d.plan === '';
  if (n < needs(d, past) && !early) { if (!past) speak(s, ctx, 'dare-held', 6, { who: d.who, n }); return; }
  if (!past) return wins(s, ctx, d, early, mends);
  // One cannot well mind something that everybody has clapped for.
  const has = s.customs.some((c) => c.act === d.last);
  const [gone] = !has && s.customs.length >= roomFor(s) ? s.customs : [];
  ends(s, ctx, d, false, 'custom');
  if (!has) s.customs = [...s.customs.filter((c) => c !== gone), { act: d.last, at: s.time }];
  speak(s, ctx, 'dare-lost', 14, { who: d.who, act: sayAtom(d.last), ...yes({ stake: d.stake, gone: gone && sayAtom(gone.act) }) });
}
/** It is over, and what has come of it is kept until it has been read. */
function ends(s: Statute, ctx: Ctx, d: Dare, won: boolean, came: Ended['came']) {
  const line = s.laws.find((l) => l.id === d.line)!;
  over(s, REST);
  s.dares.done = { day: s.day, who: d.who, law: sayLaw(line), marks: d.marks, won, came, act: d.last, stake: d.stake ?? 0 };
  ctx.first('rule', won ? 'dare-won' : 'dare-lost');
}
function wins(s: Statute, ctx: Ctx, d: Dare, early: boolean, mends: (p: Person) => void) {
  const p = darer(s, d)!;
  if (!useful(s)) {
    ends(s, ctx, d, true, 'mends');
    mends(p);
    speak(s, ctx, 'dare-mends', 14, { who: d.who });
    return;
  }
  ends(s, ctx, d, true, d.stake ? 'large' : 'favour');
  const to = d.stake ? 'large' : 'owes';
  s.dares[to] = [...s.dares[to], d.who].slice(-OWED);
  s.dares.asks = s.day + SOON;
  speak(s, ctx, 'dare-won', 14, { who: d.who, ...yes({ early, large: d.stake }) });
}
/** A hand has said a word. Where that was the last one that it took, whoever tries can read it there, and nobody waits for the morning to be told. */
export function concedes(s: Statute, ctx: Ctx, mends: (p: Person) => void) {
  const it = ctx.habit === 0 && daring(s) ? still(s) : undefined;
  if (!it || s.last.still || s.last.fest) return;
  const { d, p, all } = it;
  const early = all.size === 0;
  const way = doing(d);
  if (!early && (d.said > 1 || !way || opener(boardOf(s), p.name)(way) || [...d.marks].filter((m) => m === '0').length < NEED - 1)) return;
  d.marks += '0';
  wins(s, ctx, d, early, mends);
  // It is still the evening before the morning on which they would have found that out.
  s.dares.next += 1;
}

export const dareSignals: Readonly<Record<string, SignalSpec>> = {
  dared: { say: 'somebody says that they can get past a line', once: true, quiet: true },
  owed: { say: 'somebody who owes you a favour could see to it', quiet: true },
};
const ANSWERS = [{ value: 'yes', say: 'that they may try' }, { value: 'dear', say: 'that they may try, and that there is ennui on it' }, { value: 'no', say: 'that it is not the day for it' }];
/** `hold` gives whoever has said something the time to go on, and `mends` has somebody want something that harms nobody. */
export const dareDeeds = (hold: (s: Statute, ctx: Ctx) => void, mends: (s: Statute, ctx: Ctx, p: Person) => void): Readonly<Record<string, DeedSpec<Statute>>> => ({
  dare: {
    say: 'tell whoever says that they can get past a line {what}', chore: 'answering whoever dares you', answers: 'dared', light: true,
    comes: ({ what }) => (what === 'no' ? [] : ['dare-won', 'dare-lost', 'dare-mends', 'dare-off']),
    called: ({ what }) => (what === 'no' ? 'take up no dare' : what === 'dear' ? 'take up every dare, with ennui on it' : 'take up every dare'),
    costs: (s, { what }) => (what === 'dear' ? `${stakeOf(s)} ennui, and it is gone if they win` : undefined),
    slots: [{ name: 'what', options: (s, forHabit) => (forHabit || (s.dares.open && !s.dares.open.on) ? ANSWERS.filter((x) => x.value !== 'dear' || forHabit || useful(s)) : []) }],
    can: (s, { what }, ctx) => !!s.dares.open && !s.dares.open.on && (what === 'yes' || what === 'no' || (what === 'dear' && useful(s) && ctx.ennui >= stakeOf(s) + (ctx.habit === 0 ? 0 : pledged(s) + putBy(s) + keptElsewhere(ctx, 'pledged')))),
    because: (s, { what }, ctx) => (!s.dares.open ? 'nobody had said that they could' : s.dares.open.on ? 'you had shaken hands on it already' : what !== 'dear' ? 'nobody had said that they could'
      : !useful(s) ? 'nobody was waiting for a large favour any more' : ctx.ennui < stakeOf(s) ? `it takes ${stakeOf(s)} ennui to have something on it, and there was less than that` : 'what there was had been put by for something else'),
    act(s, { what }, ctx) {
      const d = s.dares.open!;
      hold(s, ctx);
      if (what === 'no') {
        over(s, DECLINED);
        // Then somebody else has the days.
        s.sides.next = Math.min(s.sides.next, s.day + 1);
      } else {
        [d.on, d.said] = [true, 0];
        plans(s);
      }
      if (what === 'dear') {
        d.stake = stakeOf(s);
        ctx.spend(d.stake, `to have something on it that ${d.who} does not get past you`);
        ctx.first('rule', 'stake');
      }
      speak(s, ctx, what === 'no' ? 'dare-no' : what === 'dear' ? 'dare-dear' : 'dare-on', what === 'dear' ? 9 : 6, { who: d.who });
      return true;
    },
  },
  favour: {
    say: 'call in a favour for the one whose side you have taken', answers: 'astray', light: true,
    can: (s) => owing(s) !== undefined,
    because: (s) => (!s.sides.open?.mine ? 'you were on nobody’s side' : s.sides.open.asked ? 'you had asked for one already, and one does not ask twice' : 'nobody owed you a favour'),
    act(s, _, ctx) {
      const q = s.sides.open!;
      const who = owing(s)!;
      s.dares.owes = s.dares.owes.toSpliced(s.dares.owes.indexOf(who), 1);
      // Theirs is put off by it: there is one evening, and everybody goes to look.
      Object.assign(q, { help: { x: q.mine, who, yours: true }, asked: true });
      hold(s, ctx);
      ctx.first('rule', 'favour');
      return true;
    },
  },
  see: {
    say: 'have {whom} seen to, as a favour', chore: 'calling in favours', answers: 'owed', light: true, needs: (s) => s.dares.owes.length + s.dares.large.length > 0,
    called: () => 'have them seen to, as a favour',
    starts: () => ({ whom: '@it' }),
    slots: [{ name: 'whom', options: (s, forHabit) => [...(forHabit ? [{ value: '@it', say: 'the one it is about' }] : []), ...s.last.cast.flatMap((p, i) => (seesTo(s, i) ? [{ value: `p${i}`, say: p.name }] : []))] }],
    fits: (_, { whom }, ctx) => [whom === ctx.subject ? 'whom=@it' : `whom=${whom}`],
    can: (s, { whom }, ctx) => seesTo(s, seat(whom, ctx)) !== undefined,
    because: (s) => (s.dares.owes.length + s.dares.large.length === 0 ? 'nobody owed you a favour' : 'it was about nobody who could be talked out of anything'),
    act(s, { whom }, ctx) {
      const { name } = s.last.cast[seat(whom, ctx)]!;
      const [who, p] = [seesTo(s, seat(whom, ctx))!, s.cast.find((c) => c.name === name)!];
      const from = s.dares.owes.includes(who) ? 'owes' : 'large';
      s.dares[from] = s.dares[from].toSpliced(s.dares[from].indexOf(who), 1);
      const { want } = p;
      s.dares.minds = [...s.dares.minds, { who, name, want, day: s.day + MINDS + 1 }];
      // They come back with something else to do.
      if (!WANTS[want]!.self) mends(s, ctx, p);
      hold(s, ctx);
      ctx.first('rule', 'seen-to');
      speak(s, ctx, 'favour-see', 9, { who, name, does: WANTS[want]!.say });
      return true;
    },
  },
});
const seat = (whom = '', ctx: Ctx): number => { const at = whom === '@it' ? ctx.subject : whom; return /^p\d+$/.test(at) ? Number(at.slice(1)) : -1; };

export const dareTales: Readonly<Record<string, TaleSpec<Statute>>> = {
  dares: { many: 'dares', stays: (s) => !!s.dares.open && !s.dares.open.on, help: (s) => (s.dares.open && !s.dares.open.on ? '' : undefined), say: [
    (d) => `${d.who} has read “${d.law}” for a long time, and has then looked at you. “Three mornings of five,” says ${d.who}, “whatever you write there.” It sounded quite friendly.`,
    (d) => `“That one,” says ${d.who}, and points: “${d.law}.” It can be got past on three mornings of five, says ${d.who}. Somebody has gone to fetch chairs for those who would like to watch.`,
    (d) => `${d.who} has rolled up both sleeves before “${d.law}”, and has asked whether you are doing anything for the next few mornings.`,
    (d) => `There is money on it already, and it is about “${d.law}”. ${d.who} says three mornings of five. The goat has put down a button.`,
    from(3, (d) => `“${d.law},” reads ${d.who}, aloud, and laughs, and then waits until you have asked why.`),
  ] },
  'dare-on': { many: 'dares that you took up', say: [
    (d) => `You have shaken hands on it. ${d.who} has counted the fingers afterwards, and was fair enough to count yours.`,
    (d) => `You have said that ${d.who} may try. ${d.who} has gone home to think, and can be heard doing it.`,
    (d) => `It is settled, and everybody has said what they would do in your place. They do not agree, and ${d.who} has written all of it down.`,
  ] },
  'dare-dear': { many: 'dares with ennui on them', say: [
    (d) => `You have put your ennui on the table, and ${d.who} has walked round it once. “All that,” says ${d.who}, “for me.” Since then ${d.who} has been thinking so hard that one can hear it from the street.`,
    (d) => `There is something on it now. ${d.who} has gone home, and has sent the family out for a walk, all of them, until this is over.`,
    (d) => `“A large favour, then,” says ${d.who}, “if you win,” and has stopped smiling, and has asked for a pencil.`,
  ] },
  'dare-no': { many: 'dares that you turned down', say: [
    (d) => `Not today, you have said. ${d.who} rolls both sleeves down again, one after the other, so that everybody can see.`,
    (d) => `You have other things to do. ${d.who} understands that. ${d.who} has told everybody how well.`,
  ] },
  'dare-off': { many: 'dares that came to nothing', say: [
    has('stake', (d) => `The line is gone from the board, and so are the ${d.stake} ennui that you had on it. ${d.who} has looked for them under the sponge, to be fair, and has found it very interesting there.`),
    (d) => `The line is gone from the board, so there is nothing to get past. ${d.who} had trained for it.`,
    (d) => `${d.who} came out ready for anything, and the line was not there any more. It has been agreed that this was not nice of it.`,
  ] },
  'dare-held': { many: 'mornings on which nobody got past you', say: [
    (d) => `${d.who} came out this morning with a plan, read the board, and has gone back in for another one.`,
    (d) => `You had thought of it before ${d.who} had. ${d.who} stands before the word and breathes on it, to see whether it is dry.`,
    (d) => `${d.who} has had turnips, with great concentration.`,
    (d) => `Nothing today, says ${d.who}, and that this was how it was meant to go.`,
    (d) => `${d.who} has read it from the left, and then from the right. A good many have come to watch, and somebody has sold them turnips.`,
    (d) => `“Who told you?” ${d.who} has asked. Nobody had. It was written all over ${d.who}.`,
    from(6, (d) => `${d.who} had it all worked out by midnight, and had told nobody but the goat. The goat will not look at anybody.`),
  ] },
  'dare-won': { better: 'more', many: 'dares that you won', say: [
    (d) => `Three of the mornings are yours. ${d.who} has shaken your hand, and owes you a favour, and has had that written down by somebody with a good hand.`,
    has('early', (d) => `There is nothing left that ${d.who} could think of. ${d.who} has stood before the board until noon, and has then come over and shaken your hand. ${d.large ? 'It is a large favour that you have owing.' : 'You have a favour owing.'}`),
    has('early', (d) => `“That was all of them,” says ${d.who}, and turns out both pockets. Nobody waits for the other mornings. ${d.large ? 'The favour is a large one, and has been written down large' : 'You are owed a favour'}.`),
    has('large', (d) => `Three of the mornings are yours, and so is a large favour. ${d.who} has asked how large. You have shown it with both arms, and ${d.who} has sat down.`),
    (d) => `${d.who} has lost, and says that it was close, and shows with two fingers how close. You have a favour owing. Between the fingers there is room for a goose.`,
    (d) => `“A favour, then,” says ${d.who}. “It will have to be a small one.” Then ${d.who} has asked what you do all day, to know such things.`,
  ] },
  'dare-mends': { better: 'more', many: 'people who have mended their ways', say: [
    (d) => `That was your third morning. ${d.who} had said what would happen then, and is a person of principle: from today ${d.who} means no harm to anybody. It suits them badly.`,
    (d) => `${d.who} has lost, and has mended their ways before lunch. Somebody has asked whether it hurts.`,
    (d) => `You were ahead three times, and ${d.who} has gone over to those who mean no harm. They have moved up a little on the bench, and are holding on to their things.`,
  ] },
  'dare-lost': { bad: true, many: 'dares that you lost', say: [
    has('stake', (d) => `${d.who} has got past you once too often, and has picked up your ennui, all ${d.stake} of it, and has looked bored at once. Nobody minds ${d.act} any more.${d.gone ? ` They have let go of ${d.gone} for it.` : ''}`),
    (d) => `${d.who} has got past you once more, and has bowed. They clapped, all of them, and so nobody can very well mind ${d.act} any more.${gone(d.gone)}`,
    (d) => `That was enough. ${d.who} was carried round the board, twice, and set down where it had begun. Since then nobody minds ${d.act}.${d.gone ? ` They have had enough of ${d.gone}, for that.` : ''}`,
    (d) => `${d.who} has won, and would like it to be remembered. It is to be ${d.act}: nobody minds that from today.${d.gone ? ` It has been put where ${d.gone} was, and one does not do that any more.` : ''}`,
  ] },
  'favour-back': { many: 'people who would have liked to be rid of a favour', stays: (s) => s.dares.owes.length + s.dares.large.length > 0, so: stillOwes, help: (s, d) => (stillOwes(s, d) ? '' : undefined), say: [
    (d) => `${d.who} still owes you a favour, and has not slept. Is there really nothing?${d.name ? ` There is ${d.name}, for one.` : ''}`,
    has('name', (d) => `“It is about the favour,” says ${d.who}, who has been standing by the board since early. “I could have a word with ${d.name}. I have several.”`),
    has('name', (d) => `${d.who} would like to be rid of that favour, and has been looking at ${d.name} all morning, and then at you.`),
    has('w', (d) => `${d.who} has heard what ${d.w} is waiting for, and has pointed out that there is a favour owing, and that one is not getting any younger.`),
    has('large', (d) => `${d.who} has looked at the two of them, and at the bench between them, and at you. “It was a large one, wasn’t it,” says ${d.who}.`),
  ] },
  'favour-see': { many: 'people who were seen to', say: [
    (d) => `${d.who} has had a word with ${d.name}, and then most of the others, and has taken ${d.name} home. Nobody is to come by for five days. There is soup.`,
    (d) => `You have only looked at ${d.who}, and then at ${d.name}. ${d.who} has taken ${d.name} by the arm, and they have gone for a walk. It is going to be a walk of some days.`,
    (d) => `${d.who} is seeing to ${d.name} for you, indoors. It mostly takes the form of listening. ${d.name} has a great deal to say about it all.`,
  ] },
  'favour-home': { many: 'people who were brought back', say: [
    has('goat', (d) => `The goat is back in the street, brushed. ${d.who} has not said anything. There is straw in ${d.who}’s hair, and ${d.who} is a door short.`),
    has('goat', (d) => `${d.who} has brought the goat back, five days to the hour, and says that you are even, and that the goat had been told about you.`),
    (d) => `${d.name} is back in the street. ${d.who} has slept since, in the middle of the day, on a bench. You are said to be even now.`,
    (d) => `${d.who} has brought ${d.name} back, and has learned a song about a duck, all of it. It has a great many ducks.`,
  ] },
  'favour-caught': { many: 'people who had listened for too long', say: [
    (d) => `${d.name} is back, and cured. ${d.who} has listened for five days to what ${d.name} had been after, and sees the point of it now: ${d.who} ${d.does}.`,
    (d) => `${d.who} has come back from seeing to ${d.name}, rather quiet. It turns out that it can be caught. ${d.who} ${d.does}.`,
    (d) => `“It is a good deal more interesting than you had said,” says ${d.who}, about ${d.name}’s old trouble. ${d.who} ${d.does}, and has some ideas of their own.`,
  ] },
  favour: { many: 'favours', say: [
    (d) => `${d.what}. It was for ${d.w}, and nobody had to. It was a favour, and no law has anything to say to those.`,
    has('yours', (d) => `${d.who} owed you one. ${d.what}, and has looked at you over one shoulder, to see whether that was it.`),
    has('yours', (d) => `${d.what}, because you had asked. ${d.who} says that you are even now, and has walked home rather lightly.`),
    (d) => `${d.w} has gone from door to door, and at the last one somebody has said, “Oh, very well.” ${d.what}.`,
    (d) => `${d.what}. ${d.w} had only asked whether it was very difficult.`,
  ] },
};
const gone = (x: unknown): string => (x ? ` ${cap(String(x))} is minded again. There were only so many hands to clap with.` : '');
