import { mix } from '../../core/rand.ts';
import type { Ctx, DeedSpec, SenseSpec, SignalSpec } from '../../core/types.ts';
import { keptElsewhere } from '../gifts.ts';
import { HOUR, yes } from '../tongue.ts';
import { pledged as kept } from './keeping.ts';
import { bad, boardOf, forbidders, opener, KEEN, meanings, MOST, outcome, sayWay, tell, waysOf, type Amend, type Day, type Law, type Outcome, type Person, type Way } from './law.ts';
import { away, overhears, sitting } from './dare.ts';
import { offers, rested, retold, sufferer, type Statute } from './rules.ts';
import { chalks, comesBy, noChalk, outread, rubs, takesBack, theirLine, type Chalk } from './rival.ts';
import { put, QUARRELS, type Story } from './stories.ts';
import { fits, STAYS, streetOf, thinkable } from './street.ts';
import { roomFor } from './head.ts';
import { speak } from './tongue.ts';
import { WANTS } from './wants.ts';
import { ACTS, keyOf, kindOf, sayAct, THINGS, WHEN } from './words.ts';

/**
 * Two people who want something of each other for longer than a day. Each waits for three things to be done, one after the other, by whoever it may be, and no line can order it: it does not count
 * when somebody has to. So the board has to leave that open and nothing nearer. What the first of them to get there was after stays in the street, and the other one's does not.
 */
export type Which = 'a' | 'b';
export interface Side { who: string; step: number }
export interface Quarrel {
  key: string;
  a: Side;
  b: Side;
  /** The one whose side you have taken. */
  mine: '' | Which;
  /** What it takes to sit between them is put by, and both of them wait for it. */
  put: boolean;
  /** Which of their wishes it is about this time. */
  round: number;
  /** The day on which one of them last got nearer. */
  since: number;
  brink?: true;
  /** Mornings with somebody there since the one whose side you have not taken last got anything, and one more for each word too many. */
  rush: number;
  /** The words that a hand has said since it was last morning, and when the last of them was: the first is free. */
  said: number;
  at: number;
  /** How soon that was before the last of them, and for whom yesterday was a matter for the law by then: whoever has become the worse for it opens their door. */
  before?: { rush: number; bad: string };
  /** Who does it for one of the two tomorrow, as a favour, and for which. */
  help?: { x: Which; who: string; yours?: true };
  /** You have called one in already. */
  asked?: true;
  /** The boards that have been changed since the one whose side you have taken last got anything, by their marks, and when. */
  tried: { at: number; was: number }[];
  /** In some of the quarrels after the first the one whose side you have not taken has chalk as well. */
  chalk?: Chalk;
  /** In others both of them wait for one and the same person, who is after what the story of this one is about. So what lets that one do it for the one may let them do it for the other first. */
  one?: Which;
  /** From the second quarrel on nobody says of a word what would come of it, but to whoever asks: how often somebody has, whether they have been told, until they say something, and whether they are going to be in the morning. */
  asks?: { n: number; told?: true; due?: true };
}
/** How the last one has ended, until a hand has let it be morning after that, or somebody has had it before them for some days. */
export interface Over { key: string; how: Which | 'both'; a: string; b: string; days: number; kept?: true; by?: string }
export interface Sides {
  open: Quarrel | null;
  /** How each has ended, and how often. `both` is for good. */
  ends: Record<string, { how: Which | 'both'; a: string; b: string; n: number }>;
  /** At which second of company each was last over, however it went: nobody begins with it again for a while. */
  over: Record<string, number>;
  /** The day on which there can be another one. */
  next: number;
  done: Over | null;
}
export const noSides = (): Sides => ({ open: null, ends: {}, over: {}, next: 0, done: null });

export const STEPS = 3;
const BOTH = ['a', 'b'] as const;
export const other = (x: Which): Which => (x === 'a' ? 'b' : 'a');
/** Days without a quarrel, and how many people there have to be for one. */
const REST = 7;
/** Seconds of company before what one of them has is asked for back. What came to nothing rests for an hour. */
const BACK = 600;
/** Days without either of them getting any nearer after which they let it rest. */
const SEASON = 40;
const FOLK = 5;
/** Mornings after which somebody does the one whose side you have not taken a favour. */
export const RUSH = 8;
/** So many mornings nearer the other one is for each word after the first of a morning: from the second quarrel on it is better to think about one than to say two. */
export const extra = (q: Pick<Quarrel, 'asks'>): number => (q.asks ? 2 : 1);
/** Days with somebody at the page for which it says how the last one has ended. */
const READ = 3;
/** What it takes to see to both, and how much more each time. */
const LEAST = 40;
const MORE = 20;

export const storyOf = (q: Quarrel, x: Which): Story => QUARRELS[q.key]![x];
/** What somebody has to be after to do it for this one. */
export const themeOf = (q: Quarrel, x: Which): string => storyOf(q, q.one ?? x).theme;
export function wishOf(q: Quarrel, x: Which): readonly string[] {
  return waiting(q, x)?.wish ?? [];
}
/** The next thing somebody waits for, and why it has to be that. */
export const waiting = (q: Quarrel, x: Which): { wish: readonly string[]; why: string } | undefined => {
  const { waits } = q.one && q.one !== x ? QUARRELS[q.key]!.one : storyOf(q, x);
  const it = q[x].step < STEPS ? waits[STEPS * (q.round % 2) + q[x].step] : undefined;
  return it && { wish: it[0], why: put(it[1], { w: q[x].who, o: q[other(x)].who }) };
};
/** “leads something home at dusk”: a wish, by its words. */
export function sayWish(wish: readonly string[], theme: string): string {
  const [act, thing, when] = (['act', 'thing', 'when'] as const).map((k) => wish.find((a) => kindOf(a) === k));
  const [plain] = Object.keys(WANTS[theme]!.thing);
  const what = thing ? THINGS[keyOf(thing)]!.a : 'something';
  return `${act ? sayAct(act, thing ?? `thing:${plain}`) : 'does something to'} ${what}${act ? ACTS[keyOf(act)]!.after ?? '' : ''}${when ? ` ${WHEN[keyOf(when)]!}` : ''}`;
}
/** It does not count when they had to. */
export const happens = (o: Outcome, wish: readonly string[]): boolean => !o.made && (o.end === 'wrong' || o.end === 'fine' || o.end === 'back') && fits(wish, o.way);
/** Whoever would have to do it, by their place in yesterday. */
export const doer = (s: Statute, x: Which): number => s.last.cast.findIndex((p) => p.for === (s.sides.open?.one ?? x));

/** The nearest way in which somebody could do what is waited for. */
export function goal(s: Statute, x: Which): Way | undefined {
  const p = s.last.cast[doer(s, x)];
  const street = streetOf(s.street);
  // Whoever is waited for does not think of asking before anything else, as the others may by then.
  return p && waysOf(p.want, p.trait).find((w) => fits(wishOf(s.sides.open!, x), w) && thinkable(street, w, WANTS[p.want]!));
}
/** What there still is between the board and the next thing somebody waits for. */
export interface Missing {
  p: Person;
  i: number;
  /** What they do by the board as it stands, with every line in it: which of them had its day off yesterday says nothing about the days to come. */
  o: Outcome;
  /** The nearest way of doing it that is left open, or the nearest of all where each is forbidden, or where that is much nearer. */
  way: Way;
  /** The lines that forbid it, or the one that makes them do something else first. */
  laws: Law[];
  /** What comes to their mind before that and is not forbidden, the first of it first. Each of these has to be, and `way` must not. */
  sooner: Way[];
  /** The nearest way of all, where lines forbid that one, and those lines. */
  shut?: { way: Way; laws: Law[] };
  /** The nearest way that nothing forbids but the line of the other one, which is not among `laws`: no word of yours takes it away. */
  wall?: { way: Way; law: Law };
  /** Where they would do it for the other one before that: the place of the nearest way of it among what comes sooner. */
  theirs?: number;
}
/** Whether that line is what stands before it, and there is no other way that would do. */
export const walled = ({ wall, way }: Pick<Missing, 'wall' | 'way'>): boolean => !!wall && wall.way === way;
/** Whether nothing is between them and it any more. */
const clear = (it: Missing): boolean => it.laws.length === 0 && it.sooner.length === 0 && !walled(it);
/** A line that forbids it is in the way as much as so many things that would come sooner. */
export const LINE = 10;
export function missing(s: Statute, x: Which): Missing | undefined {
  const q = s.sides.open;
  const i = q ? doer(s, x) : -1;
  if (!q || i < 0 || s.last.still || s.last.fest) return undefined;
  const p = s.last.cast[i]!;
  const [wish, street, board] = [wishOf(q, x), streetOf(s.street), boardOf(s)];
  const { off: _, ...day } = s.last;
  const theirs = theirLine(s);
  // What everybody has to do by the line of the other one is not what this one is after.
  const o = outcome(theirs?.must ? { ...board, laws: board.laws.filter((l) => l.id !== theirs.id) } : board, day, p, s.words);
  let first: Missing | undefined;
  const open = opener(board, p.name);
  const line = theirs?.id;
  const sooner: Way[] = [];
  /** The line because of which they have to do something else, and may not or would not, so that they do nothing of their own. */
  const must = board.laws.some((l) => l.must) ? outcome(board, day, { ...p, wit: MOST }, s.words) : undefined;
  const bound = must && (must.end === 'stuck' || must.made) ? board.laws.find((l) => l.id === must.law) : undefined;
  const other_ = q.one ? wishOf(q, other(x)) : [];
  const held = (it: Missing): Missing => {
    const theirs = it.sooner.findIndex((w) => fits(other_, w));
    return { ...it, ...(bound && bound.id === line && { wall: { way: it.way, law: bound } }), ...(theirs >= 0 && { theirs }) };
  };
  for (const way of waysOf(p.want, p.trait)) {
    if (!thinkable(street, way, WANTS[p.want]!)) continue;
    if (!fits(wish, way)) { if (open(way)) sooner.push(way); continue; }
    const all = forbidders(board, way, p.name);
    const [laws, wall] = [all.filter((l) => l.id !== line), all.find((l) => l.id === line)];
    if (all.length > 0) { first ??= { p, i, o, way, laws, sooner: [...sooner], ...(laws.length > 0 && { shut: { way, laws } }), ...(wall && { wall: { way, law: wall } }) }; continue; }
    if (first && first.sooner.length + LINE * (first.laws.length + Number(walled(first))) < sooner.length) return held(first);
    return held({ p, i, o, way, sooner, ...(first?.shut && { shut: first.shut }), ...(first?.wall && { wall: first.wall }), laws: bound && bound.id !== line ? [bound] : [] });
  }
  return first && held(first);
}

export interface Between extends Missing {
  /** It would happen, a line forbids it, only the line of the other one does, somebody does something that comes to them sooner, or it has not come to anybody's mind. */
  why: 'done' | 'nearer' | 'law' | 'wall' | 'nights';
  /** Evenings until it comes to their mind, and until the first of what comes sooner does. */
  nights: number;
  next: number;
}
export function between(s: Statute, x: Which): Between | undefined {
  const it = missing(s, x);
  if (!it) return undefined;
  const { o, p, laws } = it;
  const { off: _, ...day } = s.last;
  const done = tell(boardOf(s), day, s.words).some((o) => happens(o, wishOf(s.sides.open!, x)));
  return { ...it, why: done ? 'done' : laws.length > 0 ? 'law' : walled(it) && it.sooner.length === 0 ? 'wall' : o.end === 'wrong' || o.end === 'fine' ? 'nearer' : 'nights', nights: done ? 0 : it.sooner.length === 0 && x === s.sides.open!.mine ? 1 : nightsTo(s, it), next: done || !it.sooner[0] ? 0 : nightsTo(s, { p, way: it.sooner[0] }) };
}
/** How much further whoever somebody waits for thinks after an evening with turnips: the whole street is looking at them. */
export const EAGER = 20;
/** Evenings until something comes to somebody's mind. */
const nightsTo = (s: Statute, { p, way }: Pick<Missing, 'p' | 'way'>): number => Math.max(0, Math.ceil((way.cost - p.wit - (s.last.keen ? KEEN : 0)) / EAGER));
const hash = (x: string): number => { let n = 0; for (let i = 0; i < x.length; i++) n = mix(n, x.charCodeAt(i)); return n; };
/** What a word means does not change, only when it was last of use. */
const marks = new WeakMap<Amend, number>();
const markOfOne = (a: Amend): number => { let n = marks.get(a); if (n === undefined) marks.set(a, (n = hash(`${a.atom},${a.word},${a.on}`))); return n; };
/** What tells one board from another, whatever the day, and in whichever order it was written. */
export const markOf = ({ laws, amends, customs }: Pick<Statute, 'laws' | 'amends' | 'customs'>): number =>
  [...laws.map((l) => hash([l.who, l.act, l.thing, l.when, l.why, l.must, ...[...(l.names ?? [])].sort()].join())), ...amends.map(markOfOne), ...customs.map((c) => hash(c.act))].reduce((n, x) => (n + x) >>> 0, 0);
/** So many boards are remembered, each of them once: with fewer than there are on the way round, whoever goes by what is offered goes round for good. */
const TRIED = 1000;
/** A hand is about to change the board, which is taken note of. What is changed in one go is one word. What a habit changes can always be put back, and costs nobody a morning. */
export function leaves(s: Statute, ctx: Ctx) {
  overhears(s, ctx);
  const q = s.sides.open;
  if (!q?.mine || ctx.habit !== 0 || q.at === ctx.now) return;
  [q.at, q.said] = [ctx.now, q.said + 1];
  if (q.asks) delete q.asks.told;
  q.before = { rush: q.rush + (q.said > 1 && (q.asks || !q.help) ? extra(q) : 0), bad: badly(s) };
  q.rush = q.before.rush;
  const was = markOf(s);
  q.tried = [...q.tried.filter((t) => t.was !== was), { at: ctx.now, was }].slice(-TRIED);
}
/** Whether it is said of each word what would come of it: always in the first quarrel, and after that where somebody has asked, until they have said something. */
export const isTold = ({ sides: { open: q } }: Statute): boolean => !q?.asks || !!q.asks.told;
const plain = new WeakMap<Day, Day>();
/** The same yesterday with every line in it: which of them had its day off says nothing about the days to come. */
export function withAll(s: Statute): Statute {
  if (s.last.off === undefined) return s;
  let last = plain.get(s.last);
  if (!last) { const { off: _, ...rest } = s.last; plain.set(s.last, (last = rest)); }
  return { ...s, last };
}
/** For whom yesterday is a matter for the law, one letter for each, but for whoever is waited for. */
const badly = (s: Statute, all = retold(withAll(s))): string => { const mine = doer(s, s.sides.open!.mine as Which); return all.map((o, i) => Number(bad(o) && i !== mine)).join(''); };
/** A hand has changed the board. Whoever is the worse for it opens the door when the other one comes round. All that is changed in one go is held against the board from before it. */
export function costs(s: Statute, ctx: Ctx) {
  const q = s.sides.open;
  if (!q?.mine || !q.before || ctx.habit !== 0 || q.at !== ctx.now || (q.help && !q.asks)) return;
  const { rush, bad: was } = q.before;
  const all = retold(withAll(s));
  q.rush = rush + new Set([...badly(s, all)].flatMap((x, i) => (x > was[i]! ? [sufferer(s.last.cast[i]!, all[i]!)] : []))).size;
  opens(s, q);
}
/** From the second quarrel on somebody is found on the same evening as soon as there have been enough words for it. */
function opens(s: Statute, q: Quarrel) {
  if (!q.asks || !q.mine || q.help || q.rush < RUSH - 1) return;
  q.help = { x: other(q.mine), who: friendOf(s) };
  q.rush -= RUSH - 1;
  if (q.before) q.before.rush -= RUSH - 1;
}
/** The words that have come to mean what they wait for, and so forbid it. */
export function inTheWay(s: Statute, x: Which): { atom: string; word: string }[] {
  const it = between(s, x);
  const means = meanings(s);
  const law = it?.why === 'done' ? undefined : it?.shut?.laws[0];
  if (!law) return [];
  return wishOf(s.sides.open!, x).flatMap((atom) => { const word = law[kindOf(atom)]; return word !== '' && word !== atom && means(word, atom) ? [{ atom, word }] : []; });
}

/** It comes to somebody's mind overnight once nothing else would come to them sooner: nobody has to wait for that where there is nothing left to say. */
export function occurs(s: Statute): { name: string; wit: number } | undefined {
  const mine = s.sides.open?.mine;
  const it = mine ? missing(s, mine) : undefined;
  return it && clear(it) ? { name: it.p.name, wit: it.way.cost } : undefined;
}
/** Whether what somebody waits for would be done on a day on which this line is off. */
function without(s: Statute, x: Which, off: Law): boolean {
  const { name, wit = 0 } = occurs(s) ?? {};
  const day = { ...s.last, off: off.id, cast: s.last.cast.map((p) => (p.name === name ? { ...p, wit: Math.max(p.wit, wit) } : p)) };
  return tell(boardOf(s), day, s.words).some((o) => happens(o, wishOf(s.sides.open!, x)));
}
/** The line without which nobody would do it, where that has the next day off. */
export function spoils(s: Statute, x: Which): Law | undefined {
  const all = rested(s);
  const off = offers(s) ? all.find((l) => l.id === s.off) ?? all[0] : undefined;
  return off && !without(s, x, off) ? off : undefined;
}
let looks: { id: string; is: boolean } | undefined;
/** Whether no line takes its day off: tomorrow somebody would do what your side waits for, and whichever of them were gone, nobody would. Then they all want to see it. */
export function stay(s: Statute): boolean {
  const { mine } = s.sides.open ?? {};
  // The last of it never comes about with nobody there, so nobody stays for it.
  if (!mine || s.last.still || s.last.fest || (s.last.shy && s.sides.open![mine].step === STEPS - 1)) return false;
  const id = JSON.stringify([s.last.n, s.last.cast, s.laws, s.amends, s.customs, s.street, s.words.length, s.rota, s.last.off, s.last.shy, wishOf(s.sides.open!, mine)]);
  if (looks?.id !== id) {
    const it = missing(s, mine);
    looks = { id, is: !!it && clear(it) && !rested(s).some((l) => without(s, mine, l)) };
  }
  return looks.is;
}
/** Whether what your side waits for will be done tomorrow, so that there is nothing left to say about it. */
export function allSaid(s: Statute): boolean {
  const q = s.sides.open;
  return !!q?.mine && !brink(s) && (between(s, q.mine)?.why === 'done' || occurs(s) !== undefined) && !spoils(s, q.mine);
}
/** What it takes to sit between them. */
export const settling = (s: Statute): number => LEAST + MORE * Object.values(s.sides.ends).filter((e) => e.how === 'both').length;
export const brink = (s: Statute): boolean => { const q = s.sides.open; return !!q && q.a.step === STEPS - 1 && q.b.step === STEPS - 1; };
export const putBy = (s: Statute): number => (s.sides.open?.put ? settling(s) : 0);

/** Takes note of what the one whose side you have taken waits for, and of what has stayed, where the board is read. */
export function minds(s: Statute) {
  const q = s.sides.open;
  if (!q) for (const p of s.cast) delete p.for;
  s.wish = q?.mine ? [wishOf(q, q.mine)] : [];
  s.street = Object.entries(s.sides.ends).flatMap(([key, { how }]) => (how === 'both' ? BOTH : [how]).map((x) => `${key}.${x}`));
  s.asis = false;
}

/** Whoever is after what one of the two waits for, or has been after something else for longest. */
function finds(s: Statute, key: string, whom: readonly Which[], nice: (p: Person) => boolean, self: (p: Person) => boolean, not: readonly (string | undefined)[]): Person[] | undefined {
  const all: Person[] = [];
  const themes = BOTH.map((x) => QUARRELS[key]![x].theme);
  const bad = s.cast.filter((p) => !nice(p) && !self(p) && !p.for && !away(s, p.name) && !not.includes(p.name)).sort((a, b) => a.since - b.since);
  for (const x of whom) {
    const { theme } = QUARRELS[key]![x];
    const p = bad.find((p) => p.want === theme) ?? bad.find((p) => !all.includes(p) && !themes.includes(p.want));
    if (!p) return undefined;
    all.push(p);
  }
  return all;
}
/** Whoever they wait for may have turned to something else, as people do. */
export function stands(s: Statute, pin: (p: Person, x: Which) => void, nice: (p: Person) => boolean, self: (p: Person) => boolean) {
  const q = s.sides.open;
  const gone = q ? BOTH.filter((x) => (!q.one || q.one === x) && !s.cast.some((p) => p.for === x)) : [];
  if (gone.length > 0) finds(s, q!.key, gone, nice, self, [q!.a.who, q!.b.who])?.forEach((p, i) => pin(p, gone[i]!));
}
/** What is another thing about a quarrel after so many others: nothing in the first, and then one after the other that both wait for the same one, and that the other one writes a line, of either kind. */
export const kindAfter = (n: number): 'one' | 'may' | 'must' | undefined => (n === 0 ? undefined : (['must', 'one', 'may'] as const)[n % 3]!);
/** Another two, on a day on which nothing else is the matter. */
export function begins(s: Statute, ctx: Ctx, pin: (p: Person, x: Which) => void, nice: (p: Person) => boolean, self: (p: Person) => boolean, all: readonly Outcome[]): boolean {
  const { sides } = s;
  if (sides.open || s.day < sides.next || s.cast.length < FOLK) return false;
  // What one of them has can be asked for back, but not what both have.
  const keys = Object.keys(QUARRELS).filter((k) => sides.ends[k]?.how !== 'both' && s.voice.company - (sides.over[k] ?? -HOUR) >= (sides.ends[k] ? BACK : HOUR));
  const fresh = keys.filter((k) => !sides.ends[k]);
  const key = fresh.length > 0 ? fresh[ctx.roll(500, fresh.length)] : keys.sort((a, b) => sides.ends[a]!.n - sides.ends[b]!.n)[0];
  if (!key) return false;
  const was = sides.ends[key];
  const n = Object.values(sides.ends).reduce((k, e) => k + e.n, 0);
  const kind = kindAfter(n);
  const one = kind === 'one' ? QUARRELS[key]!.one.of : undefined;
  const whom = one ? [one] : BOTH;
  const doers = finds(s, key, whom, nice, self, [was?.a, was?.b]);
  if (!doers) return false;
  const left = s.cast.filter((p) => !doers.includes(p) && !self(p) && !away(s, p.name)).sort((a, b) => Number(nice(b)) - Number(nice(a)));
  const at = ctx.roll(501, Math.max(1, left.length));
  const names = [...left.slice(at), ...left.slice(0, at)].map((p) => p.name);
  const here = (name?: string) => (name && !away(s, name) && s.cast.some((p) => p.name === name) ? name : undefined);
  const a = here(was?.a) ?? names.find((n) => n !== was?.b);
  const b = here(was?.b) ?? names.find((n) => n !== a);
  if (!a || !b) return false;
  const q: Quarrel = { key, a: { who: a, step: 0 }, b: { who: b, step: 0 }, mine: '', put: false, round: was?.n ?? 0, since: s.day, rush: 0, said: 0, at: 0, tried: [], ...(one ? { one } : kind && { chalk: noChalk(kind === 'must') }), ...(kind && { asks: { n: 0 } }) };
  // Nobody waits for what is done every day in any case.
  if (BOTH.some((x) => all.some((o) => happens(o, wishOf(q, x))))) q.round += 1;
  sides.open = q;
  whom.forEach((x, i) => pin(doers[i]!, x));
  minds(s);
  ctx.first('rule', 'sides');
  ctx.first('place', `sides-${key}`);
  if (one) ctx.first('rule', 'one');
  ctx.tell(`sides-${key}`, 12, was ? { again: was.n, p: was.how === 'a' ? b : a, q: was.how === 'a' ? a : b } : { a, b });
  ctx.signal('sides');
  return true;
}

/** Nobody wants anything of anybody, for some days. */
function over(s: Statute) {
  const { wish } = s;
  rubs(s);
  s.sides.over[s.sides.open!.key] = s.voice.company;
  s.sides.next = s.day + REST;
  s.sides.open = null;
  minds(s);
  // Nobody is the worse that evening for what has just been waited for. There may be room for less by now that nobody minds.
  s.wish = wish;
  s.customs = s.customs.slice(-roomFor(s));
}
function ends(s: Statute, ctx: Ctx, how: Which | 'both', sat: true | string = '') {
  const { sides } = s;
  const q = sides.open!;
  const kept = sides.ends[q.key]?.how === how;
  sides.done = { key: q.key, how, a: q.a.who, b: q.b.who, days: 0, ...(kept && how !== 'both' && { kept }), ...(typeof sat === 'string' && sat && { by: sat }) };
  sides.ends[q.key] = { how, a: q.a.who, b: q.b.who, n: (sides.ends[q.key]?.n ?? 0) + 1 };
  over(s);
  ctx.first('rule', `stays-${q.key}-${how}`);
  if (kept && how !== 'both') { speak(s, ctx, 'got-still', 16, { w: q[how].who, o: q[other(how)].who, s: STAYS[`${q.key}.${how}`]!.say }); return; }
  ctx.tell(`got-${q.key}-${how}`, 16, how === 'both' ? { a: q.a.who, b: q.b.who, ...(sat === true ? { sat: 1 } : sat && { by: sat }) } : { w: q[how].who, o: q[other(how)].who });
}
/** Mornings until the one whose side you have not taken has the next of it: somebody has to be found on the one, and does it on the next. */
export const due = ({ help, rush, mine }: Quarrel): number => (help && help.x !== mine ? 1 : Math.max(2, RUSH - rush));
/** Whoever has nothing to do with it, and would do somebody a favour. */
const friendOf = (s: Statute): string => { const all = s.cast.filter((p) => !p.for && !away(s, p.name) && !WANTS[p.want]!.self && !BOTH.some((x) => s.sides.open![x].who === p.name)); return (all[s.day % Math.max(1, all.length)] ?? s.cast[0]!).name; };
/** Whose things that is done to. */
const ownerOf = (s: Statute, { who, x }: NonNullable<Quarrel['help']>): string => { const p = s.last.cast[doer(s, x)]; return p && p.of !== who ? p.of : (s.cast.find((c) => c.name !== who) ?? s.cast[0]!).name; };
/** A day has been lived: whether one of them has got nearer. The last of it is never without somebody there. */
export function nearer(s: Statute, ctx: Ctx, all: readonly Outcome[], seen: boolean) {
  const q = s.sides.open;
  // It is there for as long as nobody has looked, and then for some days more.
  const { done } = s.sides;
  if (done && ctx.looked) s.sides.done = done.days < READ ? { ...done, days: done.days + 1 } : null;
  if (!q) return;
  const { help } = q;
  // Whoever has nobody on their side goes round and asks. What waits for you waits also for that.
  if (seen && q.mine && !q.put && (!help || q.asks)) q.rush += 1;
  if (seen) { q.said = 0; delete q.before; }
  if (seen && q.asks?.due) q.asks = { n: q.asks.n, told: true };
  const may = (x: Which) => q[x].step < STEPS - 1 || (seen && !q.put);
  const got = BOTH.filter((x) => (all.some((o) => happens(o, wishOf(q, x))) || (seen && help?.x === x)) && may(x));
  if (help && seen) {
    const way = goal(s, help.x);
    if (got.includes(help.x) && way) speak(s, ctx, 'favour', 8, { who: help.who, w: q[help.x].who, what: sayWay({ name: help.who, of: ownerOf(s, help), want: themeOf(q, help.x) }, way), ...yes({ yours: help.yours }) });
    delete q.help;
  }
  // After the first quarrel nothing of that is forgotten, or whoever said all there is on one morning would pay for no more than a few words of it.
  if (q.mine && got.includes(other(q.mine)) && !q.asks) q.rush = 0;
  else if (q.mine && q.rush >= RUSH - 1 && !q.help && !q.asks) { q.help = { x: other(q.mine), who: friendOf(s) }; q.rush = 0; }
  opens(s, q);
  for (const x of got) {
    q[x].step += 1;
    q.since = s.day;
    if (x === q.mine) q.tried = [];
    if (all.some((o) => happens(o, wishOf({ ...q, [x]: { ...q[x], step: q[x].step - 1 } }, x)))) outread(s, ctx, x);
    if (q[x].step === STEPS) continue;
    ctx.first('rule', `nearer-${q.key}-${x}`);
    ctx.tell(`nearer-${q.key}-${x}`, 10, { w: q[x].who, o: q[other(x)].who, n: q[x].step, ...yes({ next: q.round % 2 }) });
  }
  const there = BOTH.filter((x) => q[x].step >= STEPS);
  // What is done as a favour is done before breakfast, so of two who would have it on the same day that one was first.
  if (there.length > 0) return ends(s, ctx, there.length > 1 ? (q.asks && help?.x) || 'both' : there[0]!);
  // It is for them that it was done, until the evening is over.
  if (got.length > 0) s.wish = q.mine ? [wishOf(q, q.mine), ...s.wish] : [];
  // Days that nobody has seen are not held against anybody.
  else if (!seen) q.since += 1;
  else if (!q.put && s.day - q.since > SEASON) {
    over(s);
    speak(s, ctx, 'sides-rest', 8, { a: q.a.who, b: q.b.who });
    return;
  }
  brinks(s, ctx);
  // Where yours has got the next of it that line has had its day.
  if (!q.mine || !got.includes(q.mine)) comesBy(s, ctx);
  chalks(s, ctx);
  takesBack(s, ctx);
}
/** Both of them are one thing short of it, which is said once. */
export function brinks(s: Statute, ctx: Ctx) {
  const q = s.sides.open;
  if (!q || !brink(s) || q.brink) return;
  q.brink = true;
  ctx.first('rule', 'brink');
  speak(s, ctx, 'brink', 12, { a: q.a.who, b: q.b.who }, 'brink');
}
/** Tells the habits of it, once the day has been told. */
export function calls(s: Statute, ctx: Ctx, all: readonly Outcome[]) {
  const q = s.sides.open;
  if (!q) return;
  if (!q.mine) ctx.signal('sides');
  else if (!all.some((o) => happens(o, wishOf(q, q.mine as Which)))) { const i = doer(s, q.mine); if (i >= 0) ctx.signal('astray', `p${i}`); }
  if (brink(s)) ctx.signal('brink');
}

export const sideSignals: Readonly<Record<string, SignalSpec>> = {
  sides: { say: 'two people want something of each other', once: true, quiet: true },
  astray: { say: 'nobody does what the one waits for whose side you have taken', quiet: true },
  brink: { say: 'two people are both one thing short of it', once: true, quiet: true },
};
const WHYS: Readonly<Record<string, string>> = { law: 'a line forbids it', wall: 'the line of the other one', nearer: 'something else comes sooner', nights: 'nobody has thought of it yet', done: 'nothing' };
export const sideSenses: Readonly<Record<string, SenseSpec<Statute>>> = {
  between: { say: 'what is between them and it', means: 'What keeps whoever has you on their side from the next thing that they need.', read: (s) => { const m = s.sides.open?.mine; const it = m ? between(s, m) : undefined; return !it || it.why === 'done' ? 'done' : it.shut ? 'law' : it.why; }, show: (v) => WHYS[String(v)]!, options: () => Object.entries(WHYS).map(([value, say]) => ({ value, say })) },
  waits: { say: 'what the one you side with still waits for', read: (s) => { const q = s.sides.open; return q?.mine ? STEPS - q[q.mine].step : 0; }, steps: [1, 2, 3], show: (v) => (v === 1 ? 'one thing' : `${['no', 'one', 'two', 'three'][Number(v)]} things`) },
};
const WHICH: Readonly<Record<string, string>> = { '@near': 'whoever is nearer to it', '@far': 'whoever is further from it' };
const meant = (s: Statute, who = ''): Which | undefined => {
  const q = s.sides.open;
  if (!q) return undefined;
  if (who === 'a' || who === 'b') return who;
  const near: Which = q.b.step > q.a.step ? 'b' : 'a';
  return who === '@near' ? near : who === '@far' ? other(near) : undefined;
};
/** However it ends for whoever has had anything to do with it. */
const ENDS: readonly string[] = [...Object.keys(QUARRELS).flatMap((key) => ['a', 'b', 'both'].map((how) => `got-${key}-${how}`)), 'got-still', 'sides-rest'];
export const sideDeeds = (hold: (s: Statute, ctx: Ctx) => void): Readonly<Record<string, DeedSpec<Statute>>> => ({
  side: {
    say: 'take the side of {who}', chore: 'taking sides', answers: 'sides', light: true,
    comes: () => ENDS,
    called: ({ who = '' }) => `take the side of ${WHICH[who] ?? 'one of them'}`,
    starts: () => ({ who: '@near' }),
    slots: [{ name: 'who', options: (s, forHabit) => [...(forHabit ? Object.entries(WHICH).map(([value, say]) => ({ value, say })) : []), ...(s.sides.open ? BOTH.map((value) => ({ value, say: s.sides.open![value].who })) : [])] }],
    can: (s, { who }, ctx) => { const x = meant(s, who); return !!x && s.sides.open!.mine !== x && (ctx.habit === 0 || s.sides.open!.mine === ''); },
    because: (s, { who }) => (!s.sides.open ? 'nobody wanted anything of anybody' : meant(s, who) === s.sides.open.mine ? 'you were on that side already' : 'you had taken a side already'),
    act(s, { who }, ctx) {
      const q = s.sides.open!;
      Object.assign(q, { mine: meant(s, who)!, tried: [] });
      minds(s);
      chalks(s, ctx);
      hold(s, ctx);
      ctx.first('rule', 'sided');
      return true;
    },
  },
  settle: {
    say: 'sit between the two of them until it is light', answers: 'brink', light: true,
    comes: () => ENDS,
    costs: (s) => `${settling(s)} ennui`,
    can: (s, _, ctx) => brink(s) && ctx.ennui >= settling(s) + (ctx.habit === 0 ? 0 : kept(s) + keptElsewhere(ctx, 'pledged')),
    because: (s, _, ctx) => (!s.sides.open ? 'nobody wanted anything of anybody' : !brink(s) ? 'they were not both one thing short of it' : ctx.ennui < settling(s) ? `it takes ${settling(s)} ennui to sit between them, and there was less than that` : 'what there was had been put by for something else'),
    act(s, _, ctx) {
      ctx.spend(settling(s), `to sit between ${s.sides.open!.a.who} and ${s.sides.open!.b.who}`);
      ends(s, ctx, 'both', true);
      hold(s, ctx);
      return true;
    },
  },
  seat: {
    say: 'call in a large favour for the two of them', answers: 'sides', light: true, comes: () => ENDS, needs: (s) => s.dares.large.length > 0,
    can: (s) => sitting(s) !== undefined,
    because: (s) => (!s.sides.open ? 'nobody wanted anything of anybody' : s.dares.large.length === 0 ? 'nobody owed you a large favour' : s.sides.open.a.step === 0 || s.sides.open.b.step === 0 ? 'one of them had not got anything yet' : 'whoever owed you one was one of the two'),
    act(s, _, ctx) {
      const who = sitting(s)!;
      s.dares.large = s.dares.large.toSpliced(s.dares.large.indexOf(who), 1);
      ends(s, ctx, 'both', who);
      hold(s, ctx);
      return true;
    },
  },
  ask: {
    say: 'ask what would come of each thing that could be said', handOnly: true, light: true,
    can: (s) => { const q = s.sides.open; return !!q?.mine && !isTold(s) && !q.asks!.due; },
    act(s, _, ctx) {
      const q = s.sides.open!;
      // The first time somebody happens to know. After that they go round with it, and it is known in the morning: whoever has everything read out to them is slower than whoever reads.
      q.asks = { n: q.asks!.n + 1, ...(q.asks!.n === 0 ? { told: true } : { due: true }) };
      hold(s, ctx);
      return true;
    },
  },
  promise: {
    say: 'say that you will sit between them, {when}', handOnly: true, light: true,
    slots: [{ name: 'when', options: (s) => (brink(s) ? [{ value: 'soon', say: 'and that they wait for it' }, { value: 'not', say: 'or rather not' }] : []) }],
    can: (s, { when }) => brink(s) && s.sides.open!.put !== (when === 'soon') && (when === 'soon' || when === 'not'),
    act(s, { when }) {
      s.sides.open!.put = when === 'soon';
      return true;
    },
  },
});
