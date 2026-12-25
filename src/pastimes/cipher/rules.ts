import type { Args, Ctx, Habit, Option, Part, Pastime, SenseSpec, SlotSpec, TaleData } from '../../core/types.ts';
import {
  clause, isDoing, isIdea, isJoined, isMade, isNamed, isThing, makeTongue, parse, partsOf, readAs, sayIt, saySentence, shapeOf, signOf, takesTwo, the, wordOf, wordsOf,
  type Clause, type Doing, type Out, type Sentence, type Sign, type Thing, type Tongue, type Word,
} from './tongue.ts';
import { asks as carves, chalked, cutDeeds, cutTales, keeps, lawsOf, noCut, office, DOZE, plainly, sharpens, type Cut, type Own } from './chisel.ts';
import { asksFor, belowDeeds, belowSenses, belowSignals, belowTales, comesUp, floor, goesAlong, isWornOut, listens, mayBeAbout, noBelow, PLACES, reminds, wished, type Below, type Order } from './below.ts';
import type { Carved } from './carved.ts';
import { canLay, coins, comesTrue, goesOnBelow, inVogue, joins, laidOn, noCoined, nothing, tellsOf, them, untold, used, type Coined } from './coined.ts';
import { falls, found, hears, lastWord, type Heard } from './heard.ts';
import { IDEAS } from './ideas.ts';
import { busy, gets, longingSignals, longingTales, longs, noLonging, sayWho, type Longing } from './longing.ts';
import { begs, latchDeeds, latchTales, mews, noLatch, reserved, type Latch } from './latch.ts';
import { attend, byHand, newVoice, noticed, type Voice, yes } from '../tongue.ts';
import { lineOf, tales } from './tales.ts';
import { tasks } from './tasks.ts';
import { coinedTales } from './words.ts';
import { speak, worded } from './voice.ts';
import { apply, bareYard, beside, isBody, lit, present, stands, twin, up, well, YARD, type Body, type Yard } from './yard.ts';

/** Seconds in a beat with somebody there, and once it has folded and nobody looks. */
const BEAT = 3;
/** Nobody waits for a long beat when they come back, so with nobody there only one short one in so many does anything. */
const NAP = 20;
const NAPS = 30;
const FOLDED = 1800;
/** Seconds without anybody after which it does so, and after which nothing new is shown. */
const ALONE = 180;
const AWAY = 5;
/** Seconds of company between two steps of the story: at the least, and when a word of the last one still has no slip. */
const GAP = 135;
const WAIT = 200;
/** And while there is next to nothing else to look at. */
const SOON = 24;
const CALM = 4;
/** Beats between stones that bring nothing new, while there is so little to say. */
const SLOWLY = 7;
/** Beats until the next stone, with somebody there and without. */
const NEXT = 4;
const SELDOM = 2;
/** And after one with something new on it, so that what came of it can be looked at. */
const SAVOUR = 8;
/** Beats between two times that somebody is told who is too important by now. */
const GRAND = 20;
/** Beats after which whoever has not answered to a stone is told of it once more. */
const AGAIN = 10;
/** Beats a stone lies in front of somebody before it is put on the shelf. */
const LYING = 40;
/** And when something new is waiting for its place. */
const PRESSED = 8;
export const SHELF = 4;
/** Beats from a warning until it happens. */
const WARNING = 8;
/** How often a habit can say the same thing before nobody listens, and seconds of that until they do again. */
export const WORN = 24;
const FORGOTTEN = 86_400;
/** How often an order on a nail is obeyed before a sign falls off it. */
const FRAYS = 16;
/** Seconds of company after which nobody minds any more that it has. */
const MINDS = 600;
/** Stones that count for how the reading goes. */
const LATELY = 12;
/** Seconds of company between two odd things, and beats until one settles itself. */
const ODDLY = 210;
const LAPSE = 70;
const BOOK = 24;
/** Seconds of company between two lines of the wall that give in. */
const BREATH = 40;
const HOUR = 3600;
/** Long beats, three hours of them, after which a night of which there is nothing else to tell is told as a quiet one. */
const QUIET = 18;
/** So many times in one absence are what it was like. */
const ALL_NIGHT = 8;

export type Hand = 'plain' | 'old' | 'small';
export interface Stone {
  id: number;
  row: Sign[];
  /** What was written before anybody turned it round or read one sign for another, and what was meant. */
  was: string;
  mind: string;
  hand: Hand;
  /** How deep it is cut, 0 … 3. */
  hard: number;
  /** Something on it was never seen before: it waits for whoever is there. */
  news?: true;
  /** It is no news, and has been cut for whoever has come back to a finished yard: after a while, or with nobody looking, it is a stone like any other. */
  yours?: true;
  /** It is what somebody has asked for, or what comes of asking for the same all the time. */
  asked?: 'word' | 'cross';
  /** It was a hand that asked. */
  mine?: true;
}
/** Something said, and what came of it. */
export interface Entry {
  id: number;
  row: Sign[];
  by: 'you' | 'stone' | 'habit';
  when?: Clause;
  out: Out[];
}
/** An order that goes on being so. */
export interface Nail {
  id: number;
  row: Sign[];
  /** What it really says, so that it need not be read again for everything that happens. */
  says: Sentence;
  /** How often it has been obeyed since it last lost a sign. */
  n: number;
}
/** What has left the yard dark or empty: an order that hangs on a nail, one that has lost a sign there and was carried out as it was then, a line on the wall, a stone or a habit that said so (`row`), the wind or the water, or the light itself. What a hand has said it knows. */
export interface Undid {
  row: Sign[];
  from: 'nail' | 'worn' | 'wall' | 'stone' | 'habit' | 'wind' | 'water' | 'self';
}
/** An order as it was before a sign fell off it, what is left of it, when that was, in seconds of company, and how those were who have left or gone to sleep on the word of what is left. */
export interface Broken {
  nail: Nail;
  now: Sign[];
  at: number;
  were: Partial<Yard>;
}
export interface Line {
  row: Sign[];
  /** The habit of another life that it says. */
  name: string;
  /** It was the player who had it cut, and this is what there was to say of it then. */
  cut?: Pick<Carved, 'why' | 'n'>;
  /** What it says, if it is kept from the moment at which it has given in, and whether somebody has let it be. */
  says?: Sentence;
  off?: true;
  /** What it forbids has been forbidden since it was first called for. */
  on?: true;
}
export interface Cipher {
  tongue: Tongue;
  /** The slips the player has hung under the signs, right or wrong. */
  gloss: Record<Sign, Word>;
  /** Of two that are named, whether the player takes the first for whoever does it. */
  first: 'doer' | 'done';
  /** Signs met on stones, and words for what has been seen to happen. */
  signs: Sign[];
  seen: Word[];
  /** Words that whoever is behind the wall uses by now. */
  words: Word[];
  yard: Yard;
  /** Whether stones come at all: that is a matter of whether they are awake. */
  still: number;
  bed: Stone | null;
  lying: number;
  /** A habit is about to say it, unless another one thinks better of it. */
  ready: boolean;
  /** When the habits were last told of it. */
  rang: number;
  /** It was dark then, so none of them can have read it. */
  unseen: boolean;
  shelf: Stone[];
  due: number;
  book: Entry[];
  nails: Nail[];
  sayings: string[];
  /** What habits have said, as their cards have it, how often, and when it was last listened to. */
  uses: Record<string, { n: number; at: number }>;
  /** When somebody last failed to listen. */
  deaf: number;
  wall: Line[];
  /** The lines of the wall that have given in, and when the last one did. The last of all shows by moonlight only. */
  lines: number[];
  lineAt: number;
  /** When it was last said why a line does not give in. */
  hinted: number;
  moonlit: boolean;
  read: boolean;
  /** There is a door in the wall, for whoever has said the last word. */
  door: boolean;
  step: number;
  /** Seconds of company so far, when the story last went on, and when something odd last came. */
  time: number;
  /** When whoever is behind the wall last pointed something out, by `time`. An older save does not know. */
  pointed?: number;
  news: number;
  odd: string;
  oddAt: number;
  odds: string[];
  lapse: number;
  gone: boolean;
  naps: number;
  /** Beats it has been dark, and what has been told of this absence. */
  dark: number;
  /** What has left the yard in the dark, until there is light again, and what has sent everybody away at once, until somebody has come: whoever wants to know whose doing that was is told. An older save does not know. */
  out?: Undid | null;
  empty?: Undid | null;
  night: string[];
  /** How often something has happened in this absence, and who stood in the yard when it began. */
  tally: { falls: number; worn: number; back: number; beats: number };
  there: Body[];
  /** How put out whoever is behind the wall is. */
  temper: number;
  /** 2 for a stone said as it was meant, 1 for one sent back, 0 for one that came out as something else. */
  kept: number[];
  danger: Record<Danger, number>;
  /** The stone has only come because somebody was looking, and the candle does not hear of it. */
  idle?: true;
  pair: Thing[];
  pairTill: number;
  /** Things that have been said once and are only counted from then on. */
  told: Record<string, true>;
  next: number;
  /** The line that the player cuts into the wall, and what it is once it is there. */
  cut: Cut;
  own: Own | null;
  /** Whether the cat would like to go out, or has. */
  latch: Latch;
  /** What there is below the floor, and how far the player has got there. */
  below: Below;
  /** The words that there were none for. */
  coined: Coined;
  /** The last of them that were heard, the newest first. */
  heard: Heard[];
  /** What somebody in the yard would like, and what has come of it. */
  longing: Longing;
  /** The order that has lost a sign last, until it is put right or nobody minds any more. */
  broken: Broken | null;
  /** What has been told, and in which words, and when a hand last did anything. */
  voice: Voice;
  hand: number;
}
type Danger = 'flood' | 'gale' | 'blaze' | 'stalk';
type By = Entry['by'] | 'world' | 'order' | 'idea';

const here = (ctx: Ctx) => ctx.now - ctx.here <= AWAY;
const asleep = (ctx: Ctx) => ctx.folded && !ctx.looked;
const alone = (ctx: Ctx) => asleep(ctx) || ctx.now - ctx.here > ALONE;

// ---- What the player makes of it.

/** What the player takes for the doer where one does something to another, given what it really says, or the other way round. */
const believed = (s: Cipher, c: Clause): Clause => {
  const { order } = s.tongue;
  const doer = order.indexOf('w') < order.indexOf('o');
  return doer === (s.first === 'doer') || !takesTwo(c.d) ? c : clause(c.o, c.d, c.w, c.not ? { not: true } : {});
};
/** A row as the player reads it: no sentence while a sign has no slip. */
export function reading(s: Cipher, row: readonly Sign[]): { words: (Word | undefined)[]; unread: number; sentence?: Sentence } {
  const words = row.map((x) => readAs(s.gloss, x));
  const unread = words.filter((w) => !w).length;
  if (unread > 0) return { words, unread };
  const said = parse(words as Word[], s.tongue);
  return { words, unread, sentence: { ...said, ...(said.when ? { when: believed(s, said.when) } : {}), all: said.all.map((c) => believed(s, c)) } };
}
export function sayReading(s: Cipher, row: readonly Sign[]): string {
  const { words, unread, sentence } = reading(s, row);
  if (sentence) return saySentence(sentence);
  return unread === row.length ? 'nothing you know' : words.map((w, i) => (w ? sayIt(w) : `(${shapeOf(row[i]!)})`)).join(' ');
}
const truth = (s: Cipher, row: readonly Sign[]): Sentence => parse(row.map((x) => wordOf(s.tongue, x)!), s.tongue);

const same = (a: Clause, b: Clause) => a.w === b.w && a.d === b.d && a.o === b.o && !a.not === !b.not && !a.many === !b.many;
/** Whether the player's words agree with what was seen to happen. Undefined while there is nothing to compare. */
export function agrees(s: Cipher, e: Entry): boolean | undefined {
  const { sentence } = reading(s, e.row);
  if (!sentence || !e.out.some((o) => ['did', 'law', 'order'].includes(o.r))) return undefined;
  if (!sentence.when !== !e.when || (e.when && !same(sentence.when!, e.when)) || sentence.all.length !== e.out.length) return false;
  return e.out.every((o, i) => o.r === 'absent' || o.r === 'told' || same(sentence.all[i]!, o));
}

/** Whom and what the stone in front of the player is about, as they read it. */
function meaning(s: Cipher): { w: string; d: string; o: string } {
  if (!s.bed || !lit(s.yard)) return { w: 'unread', d: 'unread', o: 'unread' };
  const { words, sentence } = reading(s, s.bed.row);
  const c = sentence?.when ? undefined : sentence?.all[0];
  if (c) return { w: c.w || 'all', d: c.d === '' ? 'name' : c.not ? `!${c.d}` : c.d, o: c.o || 'none' };
  return { w: words.find((x) => isThing(x)) ?? 'unread', d: words.find((x) => isDoing(x)) ?? 'unread', o: 'unread' };
}

/** Signs that a slip can hang under: those that were on a stone, and those that can be seen on the wall. Two on top of one another say what the two of them say. */
export const writable = (s: Cipher): Sign[] => [...new Set([...s.signs, ...s.wall.filter((_, i) => lineSeen(s, i)).flatMap((l) => l.row)])].filter((x) => !isJoined(x));
/** Whether this is one of them. */
const isWritable = (s: Cipher, sign: Sign): boolean => !isJoined(sign) && (s.signs.includes(sign) || s.wall.some((l, i) => l.row.includes(sign) && lineSeen(s, i)));
const signFor = (s: Cipher, word: string): Sign | undefined => s.signs.find((x) => readAs(s.gloss, x) === word);

// ---- What is said happens.

const seen = (s: Cipher, ...words: (Word | '' | undefined | false)[]) => {
  // What is made of two needs no slip.
  for (const w of words) if (w && !isJoined(w) && !s.seen.includes(w)) s.seen.push(w);
};

/** What of the yard has changed is noticed, and called out unless it was a hand's own doing. */
function notice(s: Cipher, ctx: Ctx, was: Yard, by: By) {
  for (const w of YARD) {
    const [a, b] = [was[w], s.yard[w]];
    if (b.n > 0 && a.n === 0) {
      ctx.first('place', w);
      ctx.first('sense', w);
    }
    if (by === 'you' || asleep(ctx)) continue;
    if (a.n > 0 && b.n === 0) ctx.signal('gone', w);
    else if (b.n > 0 && a.awake && !b.awake && w !== 'fire') ctx.signal('asleep', w);
  }
  if (lit(was) && !lit(s.yard)) {
    s.dark = 1;
    if (by === 'world') s.out = { row: [], from: 'self' };
    ctx.signal('dark', 'fire');
  } else if (!lit(was) && lit(s.yard)) {
    // Somebody had the word for it ready.
    s.out &&= null;
    speak(s, ctx, s.dark === 1 ? 'blink' : 'light', s.dark === 1 ? 5 : 3, {}, undefined, () => yes({ cat: up(s.yard, 'cat') }));
    s.dark = 0;
    // What came in the dark can be read now.
    if (s.unseen) s.rang = -1;
  }
}
const company = ({ yard }: Cipher): number => YARD.reduce((n, w) => n + Number(present(yard, w)), 0);
/** So many have to have been there for the yard to have been emptied at once. */
const MOST_OF_THEM = 3;
/** What has just been done to the yard is written down with what did it. Where one thing follows on another it is the doing of the last, which was the first to write it down. */
function wrote(s: Cipher, was: boolean, n: number, { row }: { row: readonly Sign[] }, from: Undid['from']) {
  if (was && !lit(s.yard)) s.out ??= { row: [...row], from };
  if (n >= MOST_OF_THEM && company(s) <= 1) s.empty ??= { row: [...row], from };
}
/** The same for a tale, with what was said as far as the player can read any of it. */
const behind = (s: Cipher, did: Undid | null | undefined): TaleData =>
  (did ? { from: did.from, ...(reading(s, did.row).unread < did.row.length && { order: sayReading(s, did.row).replace(/\.$/, '') }) } : {});
/** It is dark, and has been for a while. */
function inTheDark(s: Cipher, ctx: Ctx) {
  s.dark += 1;
  if (s.dark === 2) {
    speak(s, ctx, 'dark', 7, behind(s, s.out), 'dark');
    if (ctx.first('failure', 'dark')) ctx.tell('dark-heart', 9);
  }
  if (s.dark >= 4) byNight(s, ctx, 'night-dark', behind(s, s.out), 'dark');
}
/** Once in an absence each: what whoever comes back is told first. */
function byNight(s: Cipher, ctx: Ctx, kind: string, d: TaleData = {}, about?: string) {
  if (!alone(ctx) || ctx.folded || s.night.includes(kind)) return;
  s.night.push(kind);
  speak(s, ctx, kind, 16, { ...d }, about);
}
/** What sort of night it has been in the yard so far. There is always something to be said of it. */
function overnight(s: Cipher, ctx: Ctx) {
  s.tally.beats += 1;
  const here = YARD.filter((w) => present(s.yard, w));
  if (here.length > 1) s.empty &&= null;
  const left = s.there.filter((w) => !here.includes(w));
  if (here.length <= 1 && left.length > 0) byNight(s, ctx, 'night-empty', behind(s, s.empty), 'gone');
  else if (left.length >= 3) byNight(s, ctx, 'night-left', { who: listed(left), rest: listed(here) }, 'gone');
  if (s.tally.beats === QUIET && s.night.length === 0) byNight(s, ctx, 'night-quiet', { rest: listed(here) });
}
/**
 * How many places in the yard stand empty, of those whose owners have ever been heard of. Nobody misses the wind. That is what came of whatever was said, as anybody can see it. Over 322 habits and other ways to
 * write them in five old yards, 28 made a clear difference to how the yard fared: this spoke for 12 of them, and never the wrong way. How many different things came to pass was wrong as often as right, since whoever
 * sends every stone back hears less and keeps the yard.
 */
function hollows(s: Cipher, ctx: Ctx) {
  for (const w of YARD) if (s.yard[w].n === 0 && w !== 'wind' && s.words.includes(w)) ctx.tell('hollow', 0, undefined, undefined, COUNTED);
}
const COUNTED = { way: 0, quiet: true } as const;
const listed = (all: readonly Body[]) => all.map((w) => the(w)).join(', ').replace(/, ([^,]*)$/, ' and $1');

const lawOf = (n: Nail): Clause | undefined => {
  const { when, all } = n.says;
  return !when && all[0]?.not ? all[0] : undefined;
};
function wear(s: Cipher, ctx: Ctx, n: Nail) {
  n.n += 1;
  if (n.n < FRAYS) return;
  n.n = 0;
  const nail: Nail = { ...n, row: [...n.row] };
  n.row.splice(ctx.roll(40 + s.nails.indexOf(n), n.row.length), 1);
  const broken: Broken = (s.broken = { nail, now: [...n.row], at: s.time, were: {} });
  ctx.first('failure', 'fell');
  speak(s, ctx, 'fell', 12, { now: sayReading(s, n.row), was: sayReading(s, nail.row).replace(/\.$/, '') });
  n.says = truth(s, n.row);
  if (!n.says.when && !n.says.all[0]?.not) {
    // What is left of it is no order any more, so it is simply said.
    s.nails = s.nails.filter((x) => x !== n);
    const was = twin(s.yard);
    if (n.row.length > 0) utter(s, ctx, n.row, 'order');
    for (const w of YARD) if ((was[w].n > 0 && s.yard[w].n === 0) || (was[w].awake && !s.yard[w].awake)) broken.were[w] = was[w];
  }
  ctx.first('signal', 'frayed');
  ctx.signal('frayed');
}
/** The sign is put back, and the order hangs there as it did. Whoever has left or gone to sleep on the word of what was left of it was never told to. */
function mends(s: Cipher, ctx: Ctx) {
  const { nail, were } = s.broken!;
  s.broken = null;
  const key = nail.row.join(' ');
  s.nails = s.nails.filter((x) => x.id !== nail.id && x.row.join(' ') !== key);
  if (s.nails.length >= nailsOf(s)) takesOff(s, ctx);
  s.nails = [...s.nails, { ...nail, n: 0 }].sort((a, b) => a.id - b.id);
  const was = twin(s.yard);
  const back = YARD.filter((w) => were[w] && s.yard[w].n === 0);
  for (const w of back) s.yard[w] = { ...were[w]! };
  for (const w of YARD) if (were[w]?.awake) s.yard[w].awake = true;
  notice(s, ctx, was, 'you');
  speak(s, ctx, 'mended', 9, { n: back.length }, undefined, () => heard(s, nail.row));
}
/** What a row says, as far as whoever is there can read all of it. */
const heard = (s: Cipher, row: readonly Sign[]): TaleData => yes({ row: row.length > 0 && reading(s, row).unread === 0 && sayReading(s, row).replace(/\.$/, '') });
function nail(s: Cipher, ctx: Ctx, row: readonly Sign[], kind: 'law' | 'order') {
  const key = row.join(' ');
  const old = s.nails.find((n) => n.row.join(' ') === key);
  if (old) {
    old.n = 0;
    return;
  }
  s.nails.push({ id: s.next++, row: [...row], says: truth(s, row), n: 0 });
  ctx.first('rule', kind);
  speak(s, ctx, kind, s.told[kind] ? 2 : 10, {}, undefined, () => heard(s, row));
  s.told[kind] = true;
  if (s.nails.length > nailsOf(s)) takesOff(s, ctx);
}
/** The oldest order makes room. */
function takesOff(s: Cipher, ctx: Ctx) {
  const old = s.nails.shift()!;
  speak(s, ctx, 'off', 4, {}, undefined, () => heard(s, old.row));
}
/** How many orders there is room for. */
export const nailsOf = (s: Cipher): number => (s.words.includes('then') ? 3 : 2);

const forbidden = (s: Cipher, c: Clause) => s.nails.find((n) => {
  const law = lawOf(n);
  return law && covers(law, c);
});

/** Whether a line that somebody had cut, and that has given in, forbids it. It takes no nail. */
const barred = (s: Cipher, c: Clause): boolean => s.lines.some((i) => s.wall[i]!.on && !s.wall[i]!.off && s.wall[i]!.says!.all.some((x) => x.not && covers(x, c)));

const covers = (law: Clause, c: Clause) => law.d === c.d && (law.w === '' || law.w === c.w) && (law.o === '' || law.o === c.o);
/** Whether whoever is to see to the player's own line does so just now. */
const minds = (s: Cipher, ctx: Ctx): boolean => s.own !== null && office(s, here(ctx), ctx.now) === 'on';

/** Whether it forbids this, and somebody sees to that. */
const guards = (s: Cipher, ctx: Ctx, c: Clause): boolean => minds(s, ctx) && lawsOf(s.own!).some((x) => covers(x, c));

/** Whether something comes of a stone or of the yard, and not of a hand or of what somebody calls for elsewhere. */
const ofTheYard = (ctx: Ctx, by: By) => by !== 'you' && (by !== 'habit' || /^\d+$/.test(ctx.subject) || isBody(ctx.subject as Word));

/** One thing happens, whoever wanted it, unless there is an order against it. Orders that wait for it follow, or are left to whoever it is only a part of, to be obeyed `later`. */
function happen(s: Cipher, ctx: Ctx, c: Clause, by: By, depth = 0, yard = ofTheYard(ctx, by), later?: (() => void)[]): Out {
  const out = (r: Out['r']): Out => ({ ...c, r });
  const law = forbidden(s, c);
  if (law) {
    wear(s, ctx, law);
    return out('told');
  }
  if (guards(s, ctx, c)) {
    keeps(s, ctx);
    return out('told');
  }
  if (barred(s, c)) return out('told');
  // What comes of an idea comes of all that there is in it, and what follows on it follows on the word.
  const after: (() => void)[] = [];
  if (isIdea(c.d)) {
    // Whatever has only a little fire in it does not put it out.
    const so = IDEAS[c.d]!.does.filter((x) => !(x.w === 'fire' && x.d === 'shrink' && s.yard.fire.big === 0)).map((x) => happen(s, ctx, x, 'idea', depth + 1, yard, after)).filter((x) => x.r === 'did');
    hears(s, ctx, c.d);
    if (by !== 'world') gets(s, ctx, c.d, by === 'order' || !byHand(s, ctx));
    // What has been said is taken note of before whatever follows on it.
    for (const x of after) x();
    follow(s, ctx, c, depth, yard);
    return { ...out('did'), so };
  }
  // Such a word is first the one and then the other, and what follows on it follows on both.
  if (isMade(c.d)) {
    const came = partsOf(c.d).map((d) => happen(s, ctx, { ...c, d }, by, depth, yard, after).r);
    if (!came.includes('did')) {
      if (came[0] === 'absent') falls(ctx, c.d);
      return out(came[0]!);
    }
    hears(s, ctx, c.d);
    for (const x of after) x();
    follow(s, ctx, c, depth, yard);
    return out('did');
  }
  const was = twin(s.yard);
  const all: Body[] = isBody(c.w) ? [c.w] : [];
  if (c.w === '') {
    if (takesTwo(c.d)) {
      if (c.o !== '' && !together(s, c.d, c.o)) return out('absent');
    } else for (const w of YARD) {
      if (c.d === 'come' ? !s.words.includes(w) : !present(s.yard, w)) continue;
      const one = { ...c, w };
      if (guards(s, ctx, one)) keeps(s, ctx);
      else if (!forbidden(s, one) && !barred(s, one)) {
        apply(s.yard, one);
        all.push(w);
      }
    }
  } else if (isNamed(c.w)) {
    if (c.w !== s.coined.name || !them(s, ctx, c, by === 'order')) return out('absent');
    if (c.d === 'sing') wakeAll(s.yard);
    if (c.d === 'eat' && isBody(c.o)) apply(s.yard, clause(c.o, 'go'));
  } else if (c.w === 'stone') {
    if (!stones(s, ctx, c)) return out('absent');
  } else if (c.w === 'me') {
    if (c.d === 'sing') wakeAll(s.yard);
    if (c.d === 'sleep' && s.own) s.own.till = ctx.now + DOZE;
    if (c.d === 'eat' && isBody(c.o)) {
      if (!present(s.yard, c.o)) return out('absent');
      apply(s.yard, clause(c.o, 'go'));
    }
  } else {
    if (!apply(s.yard, c)) return out('absent');
    if (c.o === 'stone' && c.d === 'eat') s.shelf.shift();
    if (c.o === 'stone' && c.d === 'become') s.due = 1;
  }
  // What the floor had to say to it is said, and not what it looked like as well.
  if ((c.d === 'fall' || c.w === 'me') && by !== 'idea' && floor(s, ctx, c, was, all)) s.told[lineOf(c)[0]] = true;
  notice(s, ctx, was, by);
  // What happens by itself gives words as well.
  if (by === 'world' && here(ctx)) seen(s, c.w, c.d, c.o);
  if (ctx.folded && c.w === 'fire' && !(s.idle && yard)) {
    // It was the same light all along.
    if (c.d === 'sleep' || c.d === 'go') ctx.send('blow', 1);
    if (c.d === 'grow' || c.d === 'eat') ctx.send('tallow', 200);
  }
  // An order that follows is as much somebody’s doing as what it follows.
  const follows = () => {
    if (s.nails.length > 0 || s.own || s.coined.line) follow(s, ctx, c, depth, yard);
    if (depth === 0) holds(s, ctx, c, yard);
  };
  if (later) later.push(follows);
  else follows();
  return out('did');
}
/** Nobody said who, so everybody does it to `o`. False when it is not there. */
function together(s: Cipher, d: Doing | '', o: Thing): boolean {
  if (!isBody(o)) return false;
  if (d === 'eat') {
    const first = present(s.yard, o) && beside(s.yard, o);
    return !!first && apply(s.yard, clause(first, 'eat', o));
  }
  const all = YARD.filter((w) => w !== o && present(s.yard, w));
  for (const w of all) apply(s.yard, clause(w, 'become', o));
  return all.length > 0;
}
function wakeAll(y: Yard) {
  for (const w of YARD) if (y[w].n > 0) y[w].awake = true;
}
function follow(s: Cipher, ctx: Ctx, c: Clause, depth: number, yard: boolean) {
  for (const n of [...s.nails, ...(minds(s, ctx) ? [s.own!] : []), ...(s.coined.line ? [s.coined.line] : [])]) {
    const { when, all } = n.says;
    if (!when || !covers(when, c)) continue;
    if (depth >= 5) {
      ctx.first('failure', 'knot');
      speak(s, ctx, 'knot', 7);
      return;
    }
    const [was, before] = [lit(s.yard), company(s)];
    for (const x of all) {
      if (x.not) nail(s, ctx, signsOf(s, [x]), 'law');
      else happen(s, ctx, x, 'order', depth + 1, yard);
    }
    wrote(s, was, before, n, s.nails.includes(n as Nail) ? 'nail' : 'wall');
    if (n === s.own) keeps(s, ctx);
    else if (s.nails.includes(n as Nail)) wear(s, ctx, n as Nail);
  }
}
/** What the player has had cut in the life before is kept once it has been read, and nothing of it wears off. It hears of what happens, and not of what follows on that, so no two of them chase each other. */
function holds(s: Cipher, ctx: Ctx, c: Clause, yard: boolean) {
  for (const i of s.lines) {
    const { says, off } = s.wall[i]!;
    if (!says || off || !covers(says.when!, c)) continue;
    const [was, before] = [lit(s.yard), company(s)];
    for (const x of says.all) {
      if (x.not) s.wall[i]!.on = true;
      else if (!same(x, c)) happen(s, ctx, x, 'order', 1, yard);
    }
    wrote(s, was, before, s.wall[i]!, 'wall');
  }
}
/** Stones do as they are told as well. False when whoever it was to be done to is not there. */
function stones(s: Cipher, ctx: Ctx, { d, o }: Clause): boolean {
  const aloud = (all: Stone[]) => {
    s.shelf = s.shelf.filter((x) => !all.includes(x));
    for (const x of all) wishes(s, ctx, x, utter(s, ctx, x.row, 'stone', !!x.mine));
  };
  if (d === 'come' || d === '') [s.due, s.still] = [1, 0];
  else if (d === 'sleep') s.still = LAPSE;
  else if (d === 'go') s.shelf = [];
  else if (d === 'grow') s.temper = Math.min(9, s.temper + 3);
  else if (d === 'shrink') s.temper = 0;
  else if (d === 'fall') aloud(s.shelf.slice(0, 1));
  else if (d === 'sing') aloud([...s.shelf]);
  else if (d === 'eat' && isBody(o)) return present(s.yard, o) && apply(s.yard, clause(o, 'go'));
  else if (d === 'become' && isBody(o)) {
    s.shelf = [];
    return apply(s.yard, clause(o, 'come'));
  }
  return true;
}

/** Says a row aloud, sign for sign. */
function utter(s: Cipher, ctx: Ctx, row: readonly Sign[], by: By, wish = false): Out[] {
  const { when, all, stray } = truth(s, row);
  if (row.length === 0) {
    const was = twin(s.yard);
    wakeAll(s.yard);
    notice(s, ctx, was, by);
    ctx.first('rule', 'silence');
    ctx.tell('silence', 9);
    return [];
  }
  const [was, before] = [lit(s.yard), company(s)];
  let out: Out[];
  if (when) {
    nail(s, ctx, row, 'order');
    out = all.map((c) => ({ ...c, r: 'order' }));
    seen(s, 'then', when.w, when.d, when.o);
  } else {
    out = all.map((c) => {
      if (!c.not) return happen(s, ctx, c, by);
      nail(s, ctx, signsOf(s, [c]), 'law');
      return { ...c, r: 'law' };
    });
  }
  if (by !== 'you') wrote(s, was, before, { row }, by === 'order' ? 'worn' : by === 'habit' ? 'habit' : 'stone');
  for (const o of out) {
    if ((o.r === 'absent' || o.r === 'told') && !wish) {
      ctx.tell(o.r, s.told[o.r] ? 1 : 6);
      s.told[o.r] = true;
      continue;
    }
    if (o.r === 'absent' || o.r === 'told') continue;
    seen(s, o.w, o.d, o.o, o.many && 'many', o.not && 'not');
    if (o.r !== 'did' || wish) continue;
    // What there is to say of an idea was said when it was found.
    if (isIdea(o.d)) {
      if (!alone(ctx)) tellsOf(s, ctx, o.d, by === 'you' ? 12 : 4, { w: o.d }, true);
      continue;
    }
    const [k, kind] = lineOf(o);
    const d = { k, w: o.w, d: o.d, o: o.o };
    const joke = o.o !== '' || !!o.many;
    if (joke) byNight(s, ctx, 'by-night', d, by === 'habit' ? undefined : 'stone');
    // Each of them is told once, and to somebody. After that it is only seen.
    if (s.told[k] || alone(ctx)) ctx.tell('done', 1, d);
    else {
      speak(s, ctx, kind, joke ? 10 : 5, { ...d });
      // What had to wait for something else of its kind can still be told another time.
      if (s.voice.told[kind]!.includes(s.voice.company, 2)) s.told[k] = true;
    }
  }
  if (stray.length > 0 && by !== 'order' && !wish) {
    ctx.first('failure', 'stray');
    speak(s, ctx, 'stray', 4);
  }
  if (here(ctx) && by !== 'habit') s.coined.just = { all: doneOf(out), at: ctx.now };
  if (by !== 'world' && by !== 'order' && by !== 'idea') note(s, { id: s.next++, row: [...row], by, ...(when ? { when } : {}), out });
  return out;
}

/** What was done, one thing after the other. */
const doneOf = (out: readonly Out[]): Clause[] => out.flatMap(({ r, so, ...c }) => (r !== 'did' ? [] : so ? doneOf(so) : [c]));
/** Something happens that nobody has said in so many words, before somebody who is looking. */
function done(s: Cipher, ctx: Ctx, c: Clause, by: By) {
  const out = happen(s, ctx, c, by);
  if (!here(ctx)) return;
  s.coined.just = { all: doneOf([out]), at: ctx.now };
  if (by !== 'world') note(s, { id: s.next++, row: signsOf(s, [c]), by: 'stone', out: [out] });
}

/** The book keeps each row once, and of every sign the last places where it was seen to do something. */
function note(s: Cipher, e: Entry) {
  const key = e.row.join(' ');
  const old = s.book.find((x) => x.row.join(' ') === key);
  // What did nothing this time says less than what did something before.
  const kept = old && e.out.every((o) => o.r === 'absent' || o.r === 'told') ? { ...old, id: e.id, by: e.by } : e;
  s.book = [kept, ...s.book.filter((x) => x !== old)];
  if (s.book.length <= BOOK) return;
  const often = new Map<Sign, number>();
  for (const x of s.book) for (const sign of new Set(x.row)) often.set(sign, (often.get(sign) ?? 0) + 1);
  const at = s.book.findLastIndex((x) => x.row.every((sign) => often.get(sign)! > 2));
  s.book.splice(at > 0 ? at : s.book.length - 1, 1);
}

// ---- Whoever is behind the wall.

export function signsOf({ tongue }: Cipher, all: readonly Clause[]): Sign[] {
  const row: Sign[] = [];
  for (const c of all) for (const w of wordsOf(c, tongue)) row.push(signOf(tongue, w));
  return row;
}

function carve(s: Cipher, row: Sign[], hand: Hand): Stone {
  const mind = row.join(' ');
  let cut = row;
  if (hand === 'old') cut = [...row].reverse();
  if (hand === 'small') {
    const [a, b] = s.pair.map((w) => signOf(s.tongue, w)) as [Sign, Sign];
    cut = row.map((x) => (x === a ? b : x === b ? a : x));
  }
  return { id: s.next++, row: [...cut], was: cut.join(' '), mind, hand, hard: hand === 'plain' ? Math.ceil(s.temper / 3) : 0 };
}

/** What a hand has asked for waits until somebody is there to see it, and for whoever it is about. */
const isWished = (s: Cipher, ctx: Ctx, x: Order) => x.mine === true && !asleep(ctx) && here(ctx) && (!x.w || present(s.yard, x.w));
function nextOrder(s: Cipher, ctx: Ctx) {
  const i = s.below.orders.findIndex((x) => !x.mine || isWished(s, ctx, x));
  return i < 0 ? undefined : s.below.orders.splice(i, 1)[0];
}
/** Something to ask for, with the words there are: some of it does the yard good, some does not, and some is neither. */
function compose(s: Cipher, ctx: Ctx, yours = false): Stone {
  const things = s.words.filter(isThing).filter((w) => w !== 'me' && w !== 'stone');
  // With nobody there the stones keep to the plain words: with these among them a yard left alone for three days went from 510 of a thousand to 390.
  const doings: Doing[] = [...s.words.filter(isDoing), ...(alone(ctx) ? [] : s.coined.made).flatMap(({ w }) => (isMade(w) ? [w] : []))];
  const hands: Hand[] = ['plain', 'plain', ...(s.step > at('old') ? ['old' as const] : ['plain' as const]), ...(s.pair.length > 0 ? ['small' as const] : ['plain' as const])];
  const order = nextOrder(s, ctx);
  const asked = order && { asked: order.cross ? 'cross' as const : 'word' as const, ...(order.mine && { mine: true as const }) };
  if (order?.row) return { ...carve(s, order.row, 'plain'), ...asked };
  // What somebody has asked for by hand is on top of whom the others are to be about, and whoever is small would mix that up.
  const wish = order ? null : s.below.wish;
  const rolled = hands[ctx.roll(10, hands.length)]!;
  const hand = order?.hand ?? (wish && rolled === 'small' ? 'plain' : rolled);
  // What somebody has made turns up again: on the stones that are cut for whoever has come back, the more often the more of it there is, and now and then on any. With nobody there to see it, it would only do harm.
  const made = s.coined.made[ctx.roll(35, Math.max(1, s.coined.made.length))]?.w;
  if (made && here(ctx) && !order && !wish && (yours ? ctx.roll(36, 6) < Math.min(4, s.coined.made.length) : isIdea(made) && s.coined.step === 2 && ctx.roll(36, 9) === 0)) {
    // Never the fire, or half of these words would leave whoever has come back in the dark.
    const who = things.filter((w) => isBody(w) && w !== 'fire' && present(s.yard, w));
    return carve(s, signsOf(s, [isIdea(made) ? clause('', made) : clause(who[ctx.roll(37, Math.max(1, who.length))] ?? 'cat', made)]), 'plain');
  }
  const vogue = order || wish ? undefined : inVogue(s, ctx, things);
  if (vogue) return carve(s, signsOf(s, [vogue]), 'plain');
  const cast = ctx.roll(11, 100);
  // Whoever is small means well.
  const want = hand === 'small' || s.step < 6 || (s.coined.mild > 0 && s.coined.mild--) ? 1 : cast < 30 + s.temper * 6 ? -1 : cast < 88 ? 1 : 0;
  if (want === 0 && !wish && ctx.roll(30, 2) === 0) {
    const late = strange(s, ctx, doings);
    if (late) return carve(s, late, hand === 'small' ? 'plain' : hand);
  }
  const now = well(s.yard, s.words);
  const lately = [...s.book.slice(0, 5), ...s.shelf].map((x) => x.row.join(' '));
  const some = wish ? things.filter((w) => mayBeAbout(s, w)) : things;
  let best = clause(some[ctx.roll(9, some.length)]!);
  for (let i = 0; i < 12; i++) {
    const w = hand === 'small' && i < 7 ? s.pair[ctx.roll(200 + i * 5, 2)]! : some[ctx.roll(200 + i * 5, some.length)]!;
    const d = doings[ctx.roll(201 + i * 5, doings.length)]!;
    const o = takesTwo(d) ? things[ctx.roll(202 + i * 5, things.length)]! : '';
    if (o === w || (wish?.no && o === wish.w)) continue;
    const c = clause(w, d, o, d === 'come' && s.words.includes('many') && ctx.roll(203 + i * 5, 5) === 0 ? { many: true } : {});
    const y = twin(s.yard);
    if (!apply(y, c) || lately.includes(signsOf(s, [c]).join(' '))) continue;
    const gain = well(y, s.words) - now;
    // What would do no good may be asked for with a “not”.
    const no = gain < 0 && want > 0 && s.words.includes('not') && ctx.roll(204 + i * 5, 8) === 0;
    if (no) c.not = true;
    best = c;
    if (no || Math.sign(gain) === want) break;
  }
  const also = signsOf(s, [best, second(s, ctx, things, doings, best.w)]);
  // Only if the two do not run into each other.
  const two = !wish && s.step > at('double') && hand === 'plain' && ctx.roll(6, 3) === 0 && truth(s, also).all.length === 2;
  return { ...carve(s, two ? also : signsOf(s, [best]), hand), ...asked };
}

/** The words that say nothing about the yard are on a stone now and then, too. */
function strange(s: Cipher, ctx: Ctx, doings: readonly Doing[]): Sign[] | undefined {
  const all = (['me', 'stone', 'then'] as const).filter((w) => s.words.includes(w));
  const w = all[ctx.roll(31, Math.max(1, all.length))];
  const d = doings.filter((x) => !takesTwo(x) && x !== 'sleep' && x !== 'go');
  const other = () => clause((['fire', 'tree', 'bird', 'water'] as const)[ctx.roll(32, 4)]!, d[ctx.roll(33, d.length)]!);
  if (w === 'then') return [...signsOf(s, [other()]), s.tongue.signs.then, ...signsOf(s, [clause((['tree', 'bird', 'water'] as const)[ctx.roll(34, 3)]!)])];
  return w && signsOf(s, [clause(w, d[ctx.roll(33, d.length)]!)]);
}
/** What is said after that, in smaller signs: anything at all, to somebody else. */
function second(s: Cipher, ctx: Ctx, all: readonly Thing[], doings: readonly Doing[], not: Clause['w']): Clause {
  const w = all.filter((x) => x !== not && (!isBody(x) || present(s.yard, x)));
  const d = doings.filter((x) => !takesTwo(x));
  return clause(w[ctx.roll(7, Math.max(1, w.length))] ?? 'fire', d[ctx.roll(8, d.length)]!);
}

interface Step {
  id: string;
  /** Words that are on a stone for the first time. */
  words: readonly Word[];
  /** Who has to be there for it, and comes by themselves if need be. */
  enter?: readonly Body[];
  say?: (s: Cipher, ctx: Ctx) => readonly Clause[];
  row?: (s: Cipher) => Sign[];
  hand?: Hand;
}
const says = (id: string, words: readonly Word[], ...all: Clause[]): Step => ({ id, words, say: () => all });
/** Somebody is there before their name is, so there are two signs to tell apart. */
const pair = (w: Body, d: Doing): Step => ({ id: w, words: [w, d], enter: [w], say: () => [clause(w, d)] });
/** What the stones bring, in this order. Each can be worked out from those before it, or by trying. */
export const STEPS: readonly Step[] = [
  says('fire', ['fire'], clause('fire')),
  says('grow', ['grow'], clause('fire', 'grow')),
  says('water', ['water', 'come'], clause('water', 'come')),
  says('sleep', ['sleep'], clause('fire', 'sleep')),
  says('tree', ['tree'], clause('tree', 'come')),
  pair('bird', 'rise'),
  pair('wind', 'shrink'),
  pair('cat', 'go'),
  { id: 'then', words: ['then'], row: (s) => [...signsOf(s, [clause('fire', 'sleep')]), s.tongue.signs.then, s.tongue.signs.fire] },
  pair('door', 'sing'),
  says('me', ['me'], clause('me')),
  { id: 'eat', words: ['eat'], enter: ['cat', 'bird'], say: () => [clause('cat', 'eat', 'bird')] },
  says('many', ['many'], clause('bird', 'come', '', { many: true })),
  { id: 'old', words: [], hand: 'old', say: (_, ctx) => [[clause('tree', 'come')], [clause('tree', 'grow')], [clause('water', 'come')]][ctx.roll(5, 3)]! },
  pair('moon', 'fall'),
  { id: 'revenge', words: [], hand: 'old', enter: ['cat', 'bird'], say: () => [clause('cat', 'eat', 'bird')] },
  says('not', ['not'], clause('fire', 'sleep', '', { not: true })),
  { id: 'become', words: ['become'], say: (s) => {
    // Somebody who is here, so that it can be seen.
    const [who, whom] = (([['cat', 'bird'], ['water', 'bird'], ['tree', 'door'], ['moon', 'door'], ['bird', 'fire']] as const).find(([w]) => present(s.yard, w)) ?? ['fire', 'bird']);
    return [clause(who, 'become', whom)];
  } },
  { id: 'small', words: [], hand: 'small', say: (s) => [clause(s.pair[0]!, 'come')] },
  { id: 'double', words: [], say: () => [clause('tree', 'come'), clause('water', 'go')] },
  says('stone', ['stone'], clause('stone', 'come')),
  { id: 'blank', words: [], row: () => [] },
];
/** Asked several times at every beat. */
const PLACE_OF: Readonly<Record<string, number>> = Object.fromEntries(STEPS.map((x, i) => [x.id, i]));
const at = (id: string): number => PLACE_OF[id] ?? -1;
const PAIRS: readonly Thing[][] = [['fire', 'water'], ['tree', 'bird'], ['cat', 'bird'], ['water', 'tree'], ['moon', 'fire'], ['cat', 'door']];
function mixUp(s: Cipher, ctx: Ctx) {
  const others = PAIRS.filter((p) => p.join() !== s.pair.join());
  const [old, now] = [s.pair, others[ctx.roll(20, others.length)]!];
  s.pair = [...now];
  // The first time it is only a matter of minutes.
  s.pairTill = ctx.now + (old.length === 0 ? 540 : 10 * HOUR + ctx.roll(21, 4 * HOUR));
  if (old.length > 0) ctx.tell('other', 8, { a: old[0]!, b: old[1]!, c: now[0]!, e: now[1]! });
}

/** Odd things that happen in the yard, and are over as soon as it no longer looks like that. */
const ODDS: Record<string, { needs: readonly Word[]; may(y: Yard): boolean; set(y: Yard): void; over(y: Yard, s: Cipher): boolean }> = {
  bird: { needs: ['bird', 'shrink'], may: (y) => present(y, 'tree'), set: (y) => Object.assign(y.bird, { n: 1, big: 2, awake: true }), over: (y) => y.bird.n === 0 || y.bird.big < 2 },
  still: { needs: ['wind', 'come'], may: () => true, set: (y) => { for (const w of YARD) y[w].awake = false; }, over: (y) => YARD.filter((w) => up(y, w)).length >= 3 },
  cat: { needs: ['cat', 'fall'], may: () => true, set: (y) => Object.assign(y.cat, { n: 1, up: true, awake: true }), over: (y) => y.cat.n === 0 || !y.cat.up },
  fires: { needs: ['many', 'eat'], may: (y) => up(y, 'fire'), set: (y) => { y.fire.n = 2; }, over: (y) => y.fire.n < 2 },
  moon: { needs: ['moon', 'fall'], may: () => true, set: (y) => Object.assign(y.moon, { n: 1, up: false, awake: false }), over: (y) => y.moon.n === 0 || y.moon.up },
  tree: { needs: ['tree', 'fall'], may: () => true, set: (y) => Object.assign(y.tree, { n: 1, up: true, awake: true }), over: (y) => y.tree.n === 0 || !y.tree.up },
  cry: { needs: ['become', 'moon'], may: () => true, set: (y) => Object.assign(y.moon, { n: 0, awake: false }), over: (y) => up(y, 'moon') && y.moon.up },
  quiet: { needs: ['stone'], may: () => true, set: () => undefined, over: (_, s) => s.still === 0 },
  water: { needs: ['water', 'fall'], may: (y) => up(y, 'fire'), set: (y) => Object.assign(y.water, { n: 1, big: 2, up: true, awake: true }), over: (y) => y.water.n === 0 || !y.water.up || !present(y, 'fire') },
};

/** Whom it is about. */
const ABOUT_ODD: Record<string, Thing> = { bird: 'bird', still: 'fire', cat: 'cat', fires: 'fire', moon: 'moon', tree: 'tree', water: 'water', cry: 'moon', quiet: 'stone' };
function oddly(s: Cipher, ctx: Ctx) {
  if (s.odd !== '') {
    const { over } = ODDS[s.odd]!;
    if (over(s.yard, s)) {
      ctx.tell(`fix-${s.odd}`, 9);
      [s.odd, s.oddAt] = ['', s.time];
    } else if (--s.lapse <= 0) {
      if (s.odd === 'water') happen(s, ctx, clause('fire', 'sleep'), 'world');
      s.yard.fire.n = Math.min(1, s.yard.fire.n);
      s.yard.moon.up = true;
      for (const w of YARD) if (w !== 'moon') s.yard[w].up = false;
      s.yard.bird.big = Math.min(1, s.yard.bird.big);
      if (s.odd === 'still') happen(s, ctx, clause('fire'), 'world');
      if (s.odd === 'quiet') s.still = 0;
      if (s.odd === 'cry') apply(s.yard, clause('moon', 'come'));
      ctx.tell('lapse', 5, { k: s.odd });
      [s.odd, s.oddAt] = ['', s.time];
    } else if (s.lapse % 20 === 0) ctx.signal('odd', ABOUT_ODD[s.odd]);
    return;
  }
  if (!here(ctx) || s.time - s.oddAt < ODDLY || s.time - s.news < 30) return;
  const key = Object.keys(ODDS).find((k) => !s.odds.includes(k) && ODDS[k]!.needs.every((w) => s.words.includes(w)) && ODDS[k]!.may(s.yard));
  if (!key) return;
  const was = twin(s.yard);
  ODDS[key]!.set(s.yard);
  if (key === 'quiet') s.still = LAPSE;
  s.odds.push(key);
  [s.odd, s.lapse] = [key, LAPSE];
  ctx.first('place', `odd-${key}`);
  ctx.tell(`odd-${key}`, 10);
  notice(s, ctx, was, 'you');
  ctx.signal('odd', ABOUT_ODD[key]);
}

/** Whether it is time for the next step of the story. */
function isDue(s: Cipher, ctx: Ctx): boolean {
  if (!STEPS[s.step] || !here(ctx) || ctx.folded) return false;
  const last = STEPS[s.step - 1];
  const open = last?.words.some((w) => !s.gloss[signOf(s.tongue, w)]) ?? false;
  const early = s.step < CALM;
  const gap = Math.floor((early ? (open ? SOON * 4 : SOON) : open ? WAIT : GAP) / (ctx.again > 0 ? 2 : 1));
  return s.step === 0 || s.time - s.news >= gap;
}
function goOn(s: Cipher, ctx: Ctx): Stone | undefined {
  const step = STEPS[s.step];
  if (!step || !isDue(s, ctx)) return undefined;
  if (step.id === 'small' && s.pair.length === 0) mixUp(s, ctx);
  s.step += 1;
  s.news = s.time;
  for (const w of step.words) {
    if (!s.words.includes(w)) s.words.push(w);
    meet(s, signOf(s.tongue, w));
  }
  for (const w of step.enter ?? []) if (!up(s.yard, w)) {
    const was = twin(s.yard);
    apply(s.yard, clause(w, 'come'));
    notice(s, ctx, was, 'you');
    seen(s, w);
  }
  const stone = carve(s, step.row ? step.row(s) : signsOf(s, step.say!(s, ctx)), step.hand ?? 'plain');
  stone.hard = 0;
  stone.news = true;
  ctx.first('place', `stone-${step.id}`);
  if (step.id === 'fire') ctx.tell('slot', 6);
  else ctx.tell(`new-${step.id}`, 8);
  if (step.id === 'old' || step.id === 'small') ctx.first('sense', 'hand');
  if (step.id === 'double') ctx.first('sense', 'also');
  return stone;
}
const meet = (s: Cipher, sign: Sign) => {
  if (!s.signs.includes(sign)) s.signs.push(sign);
};

function shelve(s: Cipher, ctx: Ctx, stone: Stone) {
  s.shelf.push(stone);
  if (s.shelf.length <= SHELF) return;
  const old = s.shelf.shift()!;
  ctx.first('failure', 'shelf');
  speak(s, ctx, 'shelf', 7, {}, undefined, () => heard(s, old.row));
  sayStone(s, ctx, old);
  if (alone(ctx) && ++s.tally.falls === 3) byNight(s, ctx, 'night-shelf');
  // Nobody read it.
  s.kept[0] = 0;
}
/** A stone is said aloud, by whomever, and somebody hears whether it is what they had in mind. */
function sayStone(s: Cipher, ctx: Ctx, stone: Stone, about?: string): Out[] {
  const right = stone.row.join(' ') === stone.mind;
  keep(s, right ? 2 : 0);
  s.temper = Math.max(0, s.temper - 1);
  const out = utter(s, ctx, stone.row, 'stone', !!stone.mine);
  wishes(s, ctx, stone, out);
  if (!right) {
    ctx.first('failure', 'misread');
    speak(s, ctx, 'misread', 6, {}, about, () => yes({ hand: stone.row.join(' ') === stone.was && stone.hand, hard: stone.hard >= 2, meant: heard(s, stone.mind.split(' ')).row }));
  }
  return out;
}
/** What a hand had wished for has been said, and this is what has come of it. */
function wishes(s: Cipher, ctx: Ctx, stone: Stone, [c]: readonly Out[]) {
  if (!stone.mine || !c) return;
  if (c.r === 'did') comesTrue(s, ctx, c);
  else if (c.r === 'told') speak(s, ctx, 'wish-barred', 12);
  // It is cut once more as soon as whoever it is about is there.
  else if (c.r === 'absent' && isBody(c.w)) {
    s.below.orders.push({ row: [...stone.row], mine: true, w: c.w });
    speak(s, ctx, 'wish-waits', 12, { w: c.w });
  }
}
const hasJoined = ({ row }: Stone): boolean => row.some(isJoined);
/** Nobody is there to see what they have wished for, so it goes back down and is cut again when they are. */
function takesBack(s: Cipher) {
  const { bed } = s;
  if (!bed?.mine) return;
  s.below.orders.unshift({ row: bed.mind.split(' '), mine: true });
  [s.bed, s.lying, s.ready, s.due] = [null, 0, false, SELDOM];
}
function keep(s: Cipher, n: number) {
  s.kept = [n, ...s.kept].slice(0, LATELY);
}
function clearBed(s: Cipher, ctx: Ctx) {
  const { news } = s.bed ?? {};
  // However somebody has dealt with the first of the new words, they have seen it.
  if (s.coined.step === 1 && s.bed && hasJoined(s.bed)) Object.assign(s.coined, { step: 2, at: s.coined.time });
  s.bed = null;
  s.lying = 0;
  s.ready = false;
  s.due = alone(ctx) ? SELDOM : news ? SAVOUR : s.step <= CALM ? SLOWLY : NEXT;
}

/** Whether the next stone in a finished yard is cut for whoever has come back, or is going to be `soon`. */
const forYou = (s: Cipher, ctx: Ctx, soon = 0): boolean => ctx.folded && ctx.looked && s.time - s.news >= GAP - soon;
function deliver(s: Cipher, ctx: Ctx) {
  if (!ctx.looked || !here(ctx)) takesBack(s);
  if (s.bed && s.ready) {
    const stone = s.bed;
    clearBed(s, ctx);
    if (lit(s.yard)) sayStone(s, ctx, stone, 'stone');
    else shelve(s, ctx, stone);
  }
  // What somebody has wished for goes before what lies there, and that comes after it.
  const urgent = s.below.orders.some((x) => isWished(s, ctx, x));
  if (urgent && s.bed && !s.bed.asked && !s.ready) {
    if (!s.below.next) s.below.next = s.bed;
    [s.bed, s.lying, s.due] = [null, 0, 1];
  }
  if (s.bed) {
    s.lying += 1;
    const { news } = s.bed;
    const fresh = s.gone && here(ctx);
    // A habit that was written, woken or let back in since hears of it as well.
    if (s.rang <= ctx.written || (news ? s.lying === AGAIN * 2 : s.lying % AGAIN === 0) || (news && !s.gone && !here(ctx))) ring(s, ctx);
    if (news && here(ctx)) return;
    if (s.lying < (alone(ctx) ? SELDOM : isDue(s, ctx) ? PRESSED : LYING) && !fresh) return;
    const old = s.bed;
    clearBed(s, ctx);
    if (!alone(ctx) && !fresh) speak(s, ctx, 'waited', 3);
    shelve(s, ctx, old);
    if (fresh) s.due = 1;
  }
  if (s.still > 0 || ctx.now < s.coined.up) {
    s.still = Math.max(0, s.still - 1);
    return;
  }
  // Whoever has had an ear on the floor hears it being cut, blow by blow.
  if (s.below.ear && !s.below.next && !urgent && ctx.looked && s.words.length > 2) s.below.next = compose(s, ctx, forYou(s, ctx, SAVOUR * BEAT));
  // Not while whoever is there is still looking at what came of the last one.
  const story = s.due > NEXT ? undefined : goOn(s, ctx);
  if (!story && --s.due > 0) return;
  // With one word there is nothing else to say, and without any nothing at all.
  if (!story && (s.words.length === 0 || (s.step < 3 && !alone(ctx)))) return;
  // Habits can see to all of them by then, and whoever goes back there has come to do something.
  const yours = forYou(s, ctx);
  s.bed = story ?? (urgent ? undefined : s.below.next) ?? compose(s, ctx, yours);
  if (!story && !urgent) {
    s.below.next = null;
    wished(s, ctx, s.bed);
  }
  if (ctx.counts(SELDOM * FOLDED)) delete s.idle;
  else s.idle = true;
  if (yours) {
    [s.bed.news, s.bed.yours, s.news] = [true, true, s.time];
    if (ctx.first('rule', 'yours')) ctx.tell('for-you', 9);
  }
  if (s.bed.mine) s.bed.news = true;
  // In a finished yard nobody has to be there for the first of the words that are made of two: after a while it is a stone like any other.
  if (ctx.folded && s.coined.step === 1 && hasJoined(s.bed)) s.bed.yours = true;
  s.lying = 0;
  for (const x of s.bed.row) if (!isJoined(x)) meet(s, x);
  // A line that says what is to be done, and not when, is kept whenever a stone comes.
  if (minds(s, ctx)) {
    const [todo, was, before] = [plainly(s.own!), lit(s.yard), company(s)];
    for (const c of todo) happen(s, ctx, c, 'order', 1);
    wrote(s, was, before, s.own!, 'wall');
    if (todo.length > 0) keeps(s, ctx);
  }
  holds(s, ctx, clause('stone', 'come'), true);
  ctx.first('sense', 'about');
  if (s.step > 1) ctx.first('sense', 'does');
  if (s.words.includes('eat')) ctx.first('sense', 'whom');
  if (s.bed.hard > 0 && ctx.first('sense', 'hard')) ctx.tell('harder', 8);
  if (reading(s, s.bed.row).unread > 0) ctx.first('sense', 'unread');
  if (s.coined.step === 1 && s.bed.mine && hasJoined(s.bed)) ctx.tell('joined', 14);
  ring(s, ctx);
}
function ring(s: Cipher, ctx: Ctx) {
  if (!s.bed || s.ready) return;
  [s.rang, s.unseen] = [ctx.now, !lit(s.yard)];
  ctx.signal('stone', String(s.bed.id));
}
/** What is new on a stone is for whoever is there, and not for their habits. */
const kept = (s: Cipher, ctx: Ctx) => ctx.habit !== 0 && !!s.bed?.news && here(ctx);

// ---- What the yard does by itself.

const threatens: Record<Danger, (y: Yard) => boolean> = {
  flood: (y) => present(y, 'water') && y.water.big === 2 && !y.water.up && up(y, 'fire') && !y.fire.up,
  gale: (y) => up(y, 'wind') && up(y, 'fire') && y.wind.big > y.fire.big && !(present(y, 'door') && !y.door.awake),
  blaze: (y) => up(y, 'fire') && y.fire.big === 2 && present(y, 'tree') && !y.tree.up && !y.fire.up,
  stalk: (y) => up(y, 'cat') && present(y, 'bird') && !y.bird.up && !y.cat.up,
};
const ABOUT: Record<Danger, Body> = { flood: 'water', gale: 'wind', blaze: 'fire', stalk: 'cat' };
const COMES: Record<Danger, [Clause, string]> = {
  flood: [clause('fire', 'sleep'), 'drowned'], gale: [clause('fire', 'sleep'), 'blown'],
  blaze: [clause('fire', 'eat', 'tree'), 'burnt'], stalk: [clause('cat', 'eat', 'bird'), 'eaten'],
};

function live(s: Cipher, ctx: Ctx) {
  const slow = alone(ctx);
  const chance = (salt: number, watched: number, unwatched: number) => ctx.roll(salt, slow ? unwatched : watched) === 0;
  // Those whom a waiting stone is about stay as they are until it has been read.
  const waits = s.bed?.news && here(ctx) ? s.bed.row.map((x) => wordOf(s.tongue, x)) : [];
  for (const k of Object.keys(threatens) as Danger[]) {
    if (!threatens[k](s.yard) || (k === 'stalk' && waits.includes('bird'))) {
      s.danger[k] = 0;
      continue;
    }
    s.danger[k] += 1;
    if (s.danger[k] === 1) ctx.signal(k, ABOUT[k]);
    if (s.danger[k] < (slow ? 2 : WARNING)) continue;
    s.danger[k] = 0;
    if (busy(s, ctx, ABOUT[k])) continue;
    const [c, how] = COMES[k];
    const was = lit(s.yard);
    if (happen(s, ctx, c, 'world').r !== 'did') continue;
    if (was && s.out?.from === 'self' && (k === 'gale' || k === 'flood')) s.out.from = k === 'gale' ? 'wind' : 'water';
    ctx.first('failure', how);
    speak(s, ctx, how, 8, {}, k);
    if (k === 'flood') s.yard.water.big = 1;
    if (k === 'blaze') s.yard.fire.big = 1;
  }
  YARD.forEach((w, i) => {
    const it = s.yard[w];
    if (it.n === 0 || waits.includes(w)) return;
    if (it.awake) {
      if (chance(50 + i, 260, 28) && !busy(s, ctx, w) && happen(s, ctx, clause(w, 'sleep'), 'world').r === 'did' && w !== 'fire') speak(s, ctx, 'tired', 3, { who: w }, undefined, () => yes({ up: it.up }));
    } else if (w !== 'fire' && w !== 'door' && chance(60 + i, 200, 24) && happen(s, ctx, clause(w, 'go'), 'world').r === 'did') speak(s, ctx, 'left', 6, { who: w }, 'asleep', () => yes({ up: it.up }));
  });
  if (up(s.yard, 'fire') && s.yard.fire.big > 0 && chance(70, 120, 16)) happen(s, ctx, clause('fire', 'shrink'), 'world');
  if (present(s.yard, 'water') && s.yard.water.big < 2 && chance(71, 150, 22)) happen(s, ctx, clause('water', 'grow'), 'world');
  if (up(s.yard, 'wind') && s.yard.wind.big < 2 && chance(72, 160, 30)) happen(s, ctx, clause('wind', 'grow'), 'world');
  if (present(s.yard, 'tree') && !present(s.yard, 'water') && chance(73, 60, 8)
    && happen(s, ctx, clause('tree', 'shrink'), 'world').r === 'did' && !present(s.yard, 'tree')) speak(s, ctx, 'withered', 7);
}

// ---- The wall.

/** What each habit of the first pastime comes to in this language. */
const HABITS: readonly { key: string; when: Clause; then: Clause }[] = [
  { key: 'dark', when: clause('fire', 'sleep'), then: clause('fire', 'come') },
  { key: 'draught', when: clause('wind', 'come'), then: clause('fire', 'sleep', '', { not: true }) },
  { key: 'smoke', when: clause('fire', 'grow'), then: clause('fire', 'shrink') },
  { key: 'low', when: clause('fire', 'shrink'), then: clause('fire', 'grow') },
];
/** `cut` are the lines that the player has had cut in the life before. They stand in the order in which they can be read, and what there would have been anyway fills the rest. */
function inscribe(t: Tongue, before: readonly Habit[], cut: readonly Carved[] = []): Line[] {
  const signs = (words: readonly Word[]) => words.map((w) => signOf(t, w));
  const order = (when: Clause, ...all: Clause[]) => signs([...(all[0]!.w === 'me' ? [] : ['me' as const]), ...wordsOf(when, t), 'then', ...all.flatMap((c) => wordsOf(c, t))]);
  const last = (c?: Clause) => Math.max(0, ...(c ? wordsOf(c, t) : []).map((w) => STEPS.findIndex((x) => x.words.includes(w))));
  const theirs = cut.map(({ name, when, then, also, why, n }) => { const all = [then, ...(also ? [also] : [])]; return { row: order(when, ...all), name, cut: { ...(why && { why }), ...(n && { n }) }, ...(!when.not && { says: { when, all, stray: [] } }), late: Math.max(last(when), last(then), last(also)) }; }).sort((a, b) => a.late - b.late).map(({ late: _, ...line }): Line => line);
  const rows = theirs.map((l) => l.row.join());
  const lines: Line[] = [
    ...HABITS.map(({ key, when, then }) => ({ row: order(when, then), name: before.find((h) => h.when.p === 'ember' && h.when.key === key && h.dos.some((d) => d.p === 'ember'))?.name ?? '' })),
    { row: order(clause('moon', 'come'), clause('me', 'sleep', '', { not: true })), name: '' },
    { row: order(clause('stone', 'come'), clause('me', 'sing')), name: '' },
  ];
  return [
    ...theirs, ...lines.filter((l) => !rows.includes(l.row.join())).slice(0, PLACES - theirs.length),
    { row: signs(wordsOf(clause('me', 'go', '', { not: true }), t)), name: '' },
  ];
}
export const lineRead = (s: Cipher, l: Line): boolean => l.row.every((x) => readAs(s.gloss, x) !== undefined);
export const lineRight = (s: Cipher, l: Line): boolean => l.row.every((x) => readAs(s.gloss, x) === wordOf(s.tongue, x));

const LAST = HABITS.length + 2;
const SLEEPS = clause('fire', 'sleep');
/** Whether a line can be seen at all. */
export const lineSeen = (s: Cipher, i: number): boolean => i < LAST || s.moonlit;

/** The wall gives in one line at a time. */
function readWall(s: Cipher, ctx: Ctx) {
  if (s.read || !here(ctx) || s.time - s.lineAt < BREATH) return;
  // Whatever stands there, there is no end to it before all the words have come.
  if (s.lines.length === LAST && !s.moonlit && s.step > at('stone')) {
    if (ctx.first('rule', 'seventh')) ctx.tell('seventh', 10);
    const [moon, fire] = [up(s.yard, 'moon') && s.yard.moon.up, up(s.yard, 'fire')];
    if (!moon || fire) {
      // Each light on its own says what the wall would look like by it.
      if (s.time - s.hinted < WAIT) return;
      // Whoever has cut into the wall that the fire is to stay has to put somebody to bed first.
      const mine = guards(s, ctx, SLEEPS) || (minds(s, ctx) && !!s.own!.says.when && covers(s.own!.says.when, SLEEPS));
      const guarded = moon && (mine || barred(s, SLEEPS) || s.lines.some((i) => { const { says, off } = s.wall[i]!; return !!says && !off && covers(says.when!, SLEEPS); }));
      ctx.tell(guarded ? 'guarded' : moon ? 'both' : fire ? 'smooth' : 'thumb', 9, guarded ? { w: mine ? s.own!.keeper : 'me' } : {});
      s.hinted = s.time;
      return;
    }
    s.moonlit = true;
    ctx.first('place', 'moonlight');
    ctx.tell('moonlight', 12);
    s.lineAt = s.time;
    return;
  }
  const i = s.wall.findIndex((l, k) => !s.lines.includes(k) && lineSeen(s, k) && lineRead(s, l) && lineRight(s, l));
  if (i < 0) {
    // Whoever has made sense of all the signs but one is told in which line the nonsense is.
    const odd = s.wall.findIndex((l, k) => !s.lines.includes(k) && lineSeen(s, k) && lineRead(s, l));
    if (odd < 0 || s.time - s.hinted < WAIT) return;
    ctx.tell('nonsense', 8, { line: ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'last'][odd]! });
    s.hinted = s.time;
    return;
  }
  const { name, cut } = s.wall[i]!;
  s.lines.push(i);
  s.lineAt = s.time;
  ctx.first('rule', `line-${s.lines.length}`);
  if (i === LAST) {
    s.read = true;
    const mine = s.wall.filter((l) => l.cut).length;
    ctx.tell(mine > 0 ? 'wall-cut' : 'wall', 16, mine > 0 ? { n: mine } : {});
  } else if (cut) speak(s, ctx, s.lines.length === 1 ? 'cut-first' : 'cut-too', 14, { name, line: sayReading(s, s.wall[i]!.row), ...yes({ why: cut.why, n: cut.n }) });
  else if (name !== '') ctx.tell(s.lines.length === 1 ? 'yours' : 'yours-too', 13, { name, line: sayReading(s, s.wall[i]!.row) });
  else ctx.tell(`line-${Math.min(s.lines.length, 6)}`, 12, { line: sayReading(s, s.wall[i]!.row) });
}

// ---- What a habit can say.

const known = (s: Cipher, is: (w: Word) => boolean) => s.signs.flatMap((x) => { const w = readAs(s.gloss, x); return w && is(w) ? [w] : []; });
const option = (value: string, say = sayIt(value as Word)): Option => ({ value, say });
const things = (s: Cipher) => known(s, isThing).map((w) => option(w, the(w as Thing)));
const doings = (s: Cipher): Option[] => known(s, (w) => isDoing(w) && !isIdea(w)).flatMap((d) => [option(d), ...(known(s, (w) => w === 'not').length > 0 ? [option(`!${d}`, `not ${sayIt(d as Word)}`)] : [])]);
const sayValue = (v: string): string => (v.startsWith('!') ? `not ${sayValue(v.slice(1))}` : v === '@it' ? 'it' : v === 'me' ? v : sayIt(v as Word));

/** The signs for what a card says, or undefined while a word on it has none. */
function rowOf(s: Cipher, args: Args, ctx: Ctx): Sign[] | undefined {
  const { who = '', does = 'name', whom = 'none' } = args;
  if (who.startsWith('=')) return who.slice(1).split(' ').filter((x) => s.signs.includes(x));
  const w = who === '@it' ? (isThing(ctx.subject as Word) ? ctx.subject : meaning(s).w) : who;
  const d = does.replace('!', '');
  const c = clause(isThing(w as Word) ? (w as Thing) : '', isDoing(d as Word) ? (d as Doing) : '', isThing(whom as Word) && takesTwo(d as Doing) ? (whom as Thing) : '', does.startsWith('!') ? { not: true } : {});
  if (c.w === '' && (c.d === '' || w !== 'all')) return undefined;
  const said = wordsOf(believed(s, c), s.tongue);
  // In some languages “everybody, eat, the bird” is what is said for the bird eating.
  if (c.w === '' && c.o !== '') {
    const { all: [only, more] } = parse(said, s.tongue);
    if (!only || more || !same(only, believed(s, c))) return undefined;
  }
  const row = said.map((x) => signFor(s, x));
  return row.every((x) => x !== undefined) ? row : undefined;
}

/** A hand has said something that no card has words for, so that a habit can say it as well. */
function saying(s: Cipher, row: readonly Sign[]) {
  const key = row.join(' ');
  if ((row.length > 1 || isJoined(key)) && argsOf(s, row).who!.startsWith('=')) s.sayings = [key, ...s.sayings.filter((x) => x !== key)].slice(0, 6);
}
/** The same row, as a card would say it. */
function argsOf(s: Cipher, row: readonly Sign[]): Args {
  const { sentence } = reading(s, row);
  const [c, more] = sentence?.all ?? [];
  if (!c || more || isIdea(c.d) || sentence!.when || c.many || sentence!.stray.length > 0) return { who: `=${row.join(' ')}`, does: 'name', whom: 'none' };
  return { who: c.w || 'all', does: c.d === '' ? 'name' : c.not ? `!${c.d}` : c.d, whom: c.o || 'none' };
}

/** What the second thing on a stone wants done, as the player reads it. */
function afterThat(s: Cipher): string {
  if (!s.bed || !lit(s.yard)) return 'unread';
  const { sentence } = reading(s, s.bed.row);
  const c = sentence?.when ? undefined : sentence?.all[1];
  return !sentence ? 'unread' : !c ? 'none' : c.d === '' ? 'name' : c.not ? `!${c.d}` : c.d;
}
/** A line of the wall that somebody had cut and has read, by its place. */
const keptLine = (s: Cipher, at = ''): Line | undefined => (s.lines.includes(Number(at)) && at !== '' && s.wall[Number(at)]?.says ? s.wall[Number(at)] : undefined);
const readable = (s: Cipher) => s.bed !== null && lit(s.yard);
/** Why nothing can be done with the stone, or `otherwise`. */
const unread = (s: Cipher, ctx: Ctx, otherwise: string): string => (!s.bed ? 'no stone lay there' : kept(s, ctx) ? (s.bed.yours ? 'that stone had been cut for you' : 'there was something new on the stone, and it was kept for you') : !lit(s.yard) ? 'it was too dark to read' : otherwise);
const stateOf = (s: Cipher, w: Body) => {
  const it = s.yard[w];
  return it.n === 0 ? 'gone' : !it.awake ? 'asleep' : it.big === 2 ? 'large' : it.big === 0 ? 'small' : 'awake';
};
const STATES = ['awake', 'asleep', 'large', 'small', 'gone'].map((v) => option(v, v));
const bodySense = (w: Body): SenseSpec<Cipher> => ({ say: the(w), read: (s) => stateOf(s, w), options: () => STATES });
const HANDS: Record<Hand, string> = { plain: 'the usual one', old: 'the old one', small: 'the small one' };
const words = (extra: readonly Option[], list: (s: Cipher) => readonly Option[]) => (s: Cipher) => [...list(s), ...extra];
const sayWord = (v: string | number | boolean) => (({ all: 'everybody', none: 'nobody', name: 'only a name', unread: 'something you cannot read' }) as Record<string, string>)[String(v)] ?? (isThing(v as Word) ? the(v as Thing) : sayValue(String(v)));
const UNKNOWN = [option('none', 'nothing'), option('one', 'one sign'), option('more', 'more than one sign'), option('dark', 'all of it, for it is dark')];
const OFFICE = [option('on', 'awake and at it'), option('asleep', 'asleep'), option('large', 'too important'), option('gone', 'not there')];
const UNREAD = option('unread', 'something you cannot read');

/** What can be said, by hand sign for sign and by a habit in the player's words: aloud, or down through the floor. */
const SAID: readonly SlotSpec<Cipher>[] = [
  {
    name: 'who', options: (s, forHabit) => (forHabit
      ? [option('@it', 'whoever it is about'), ...things(s), option('all', 'to everybody'), ...s.sayings.map((x) => option(`=${x}`, `“${sayReading(s, x.split(' '))}”`))]
      : s.signs.map((x) => option(`=${x}`, s.gloss[x] ?? shapeOf(x)))),
  },
  { name: 'does', options: (s, forHabit) => (forHabit ? [option('name', 'only the name'), ...doings(s)] : [option('name', 'only the name')]) },
  { name: 'whom', options: (s, forHabit) => (forHabit ? [option('none', 'and no more'), ...things(s)] : [option('none', 'and no more')]) },
];
/** What a hand has said, as a card would say it. */
function heardAs(s: Cipher, { who = '' }: Args, ctx: Ctx): string[] {
  const { who: w, does, whom } = argsOf(s, who.slice(1).split(' ')) as { who: string; does: string; whom: string };
  return [...(w === ctx.subject ? ['who=@it'] : []), `who=${w}`, `does=${does}`, `whom=${whom}`];
}
const sayingOf = ({ who = '', does = 'name', whom = 'none' }: Args): string => (who.startsWith('=') ? `Say “${who.slice(1).split(' ').map((x) => shapeOf(x).replace('the ', '')).join(', ')}”`
        : who === '@it' ? (does === 'name' ? 'Say its name' : `Tell it ${does.startsWith('!') ? 'not to' : 'to'} ${sayValue(does.replace('!', ''))}${whom === 'none' ? '' : ` ${the(whom as Thing)}`}`) : `Say “${[sayValue(who === 'all' ? 'everybody' : who), does === 'name' ? '' : sayValue(does), whom === 'none' ? '' : sayValue(whom)].filter(Boolean).join(' ')}”`);
/** Why something could not be said. */
function unsaid(s: Cipher, { who = '', does = 'name', whom = 'none' }: Args, ctx: Ctx): string {
  if (s.step <= at('water')) return 'you knew too few words to say anything of your own';
  const w = who === '@it' && !isThing(ctx.subject as Word) ? meaning(s).w : who;
  if (w === 'unread') return !s.bed ? 'it was not about anything that had a name' : lit(s.yard) ? 'you could not read whom it was about' : 'it was too dark to read whom it was about';
  const word = [w, does.replace('!', ''), whom].find((x) => (isThing(x as Word) || isDoing(x as Word)) && !signFor(s, x as Word));
  return word ? `you had no sign for “${sayIt(word as Word)}”` : 'nobody would have understood it like that';
}

/** What had been asked for word for word before it was known who asks: it was a hand, or as good as one. */
function asWished(s: Cipher): Cipher {
  const mine = <T extends Stone | null>(x: T): T => (x?.asked === 'word' ? { ...x, mine: true } : x);
  return { ...s, bed: mine(s.bed), below: { ...s.below, next: mine(s.below.next), orders: s.below.orders.map((x) => (x.row && !x.cross ? { ...x, mine: true as const } : x)) } };
}

/** Each word made of two has a sentence of its own now, so there is one way to tell of each, and nobody has written down when any was last told. */
function withSentences(s: Cipher): Cipher {
  const told = Object.fromEntries(Object.entries(s.voice.told).map(([kind, x]) => [kind, /^coin(-head|-tail|-turned|-near|-other)?$/.test(kind) ? x.slice(0, 2) : x]));
  return { ...s, voice: { ...s.voice, told }, coined: { ...s.coined, said: {} } };
}

export const cipher: Pastime<Cipher> = {
  id: 'cipher',
  no: 7,
  name: 'Cipher',
  v: 10,
  migrations: { 1: (old) => ({ ...(old as Cipher), cut: noCut(), own: null }), 2: (old) => ({ ...(old as Cipher), voice: newVoice(), hand: -99 }), 3: (old) => ({ ...(old as Cipher), below: noBelow() }), 4: (old) => ({ ...asWished(old as Cipher), coined: noCoined() }), 5: (old) => ({ ...(old as Cipher), coined: { ...(old as Cipher).coined, heard: 0 } }), 6: (old) => ({ ...(old as Cipher), latch: noLatch() }), 7: (old) => withSentences(old as Cipher), 8: (old) => ({ ...(old as Cipher), heard: [] }), 9: (old) => ({ ...(old as Cipher), coined: { ...(old as Cipher).coined, pays: -1, spent: -1 }, longing: noLonging(), broken: null }) },
  later: true,

  begin(ctx) {
    const tongue = makeTongue(ctx.roll);
    const yard = bareYard();
    Object.assign(yard.fire, { n: 1, big: 0, awake: true });
    const s: Cipher = {
      tongue, gloss: {}, first: 'doer', signs: [], seen: ['fire'], words: [], yard, still: 0, bed: null, lying: 0, ready: false, rang: -1, unseen: false, shelf: [], due: 1, book: [], nails: [], sayings: [],
      uses: {}, deaf: -1, wall: inscribe(tongue, ctx.before), lines: [], lineAt: 0, hinted: 0, moonlit: false, read: false, door: false, step: 0, time: 0, news: 0, odd: '', oddAt: 0, odds: [], lapse: 0, gone: false, naps: 0, dark: 0, night: [], tally: { falls: 0, worn: 0, back: 0, beats: 0 }, there: [],
      temper: 0, kept: [], danger: { flood: 0, gale: 0, blaze: 0, stalk: 0 }, pair: [], pairTill: 0, told: {}, next: 1, cut: noCut(), own: null, latch: noLatch(), below: noBelow(), coined: noCoined(), heard: [], longing: noLonging(), broken: null, voice: newVoice(), hand: -99,
    };
    ctx.first('place', 'fire');
    ctx.first('sense', 'fire');
    if (ctx.again > 0) {
      // Whoever has been here before is spared the first words of it, though not what they are now.
      const upTo = at('wind');
      for (const { words: some } of STEPS.slice(0, upTo)) for (const w of some) {
        s.words.push(w);
        s.seen.push(w);
        meet(s, signOf(tongue, w));
        s.gloss[signOf(tongue, w)] = w;
      }
      s.seen = [...new Set(s.seen)];
      s.step = upTo;
      for (const w of ['fire', 'water', 'tree', 'bird'] as const) {
        Object.assign(yard[w], { n: 1, big: 1, awake: true });
        ctx.first('place', w);
        ctx.first('sense', w);
      }
      ctx.tell('begin-again', 10);
    } else ctx.tell('begin', 10);
    return s;
  },

  beats: { looked: BEAT, folded: FOLDED },
  waits: ({ coined: { want, asked, name, visits }, longing: { on } }) => (on && !on.due ? [{ key: `longing ${on.plot} ${on.got.length}`, say: `${sayWho(on)} would like something` }] : want ? [{ key: `word ${want.w}`, say: want.w === 'name' ? 'Whoever carves has no name' : `A riddle: “${sayIt(want.w)}”` }] : name && visits === 0 ? [{ key: `name ${asked.length}`, say: `${sayIt(name)} waits to be called` }] : []),
  beat(s, ctx) {
    if (alone(ctx) && !ctx.folded && ++s.naps % NAPS !== 0) {
      s.gone = true;
      return NAP;
    }
    // As the habits have left it.
    if (alone(ctx)) hollows(s, ctx);
    if (here(ctx) || s.voice.company % 2 === 0) attend(s.voice, ctx, s.time % 2 === 0 ? BEAT - 1 : BEAT + 1);
    if (here(ctx)) {
      [s.night, s.tally, s.there] = [[], { falls: 0, worn: 0, back: 0, beats: 0 }, YARD.filter((w) => present(s.yard, w))];
      if (s.gone) s.news = Math.min(s.news, s.time - WAIT);
      if (s.gone) s.oddAt = Math.min(s.oddAt, s.time - ODDLY + 60);
      s.time += BEAT;
    }
    // It waits for a minute, and then somebody else sees to it.
    if (s.bed?.yours && (asleep(ctx) || s.lying >= 2 * AGAIN - 1)) {
      delete s.bed.news;
      delete s.bed.yours;
    }
    // Whoever has such words can ask which of them was heard last, also before any has been since then.
    if (s.coined.step === 2 && here(ctx)) ctx.first('sense', 'word');
    // First of all: whoever has the word ready had the time since the last beat to say it.
    if (!lit(s.yard)) inTheDark(s, ctx);
    deliver(s, ctx);
    if (!here(ctx) && s.below.down) comesUp(s);
    listens(s, ctx);
    if (here(ctx)) reminds(s, ctx, s.step === STEPS.length);
    const theirs = ctx.looked && here(ctx) ? goesOnBelow(s, ctx, BEAT, s.step > at('door') && s.time - s.news >= 30) : undefined;
    if (theirs) {
      s.below.orders.unshift({ row: signsOf(s, [theirs]), mine: true });
      s.due = 1;
    }
    if (ctx.looked && here(ctx) && !s.below.down) longs(s, ctx, (w) => apply(s.yard, clause(w, 'come')));
    if (s.broken && s.time - s.broken.at >= MINDS) s.broken = null;
    if (ctx.looked && here(ctx) && !s.bed?.news) untold(s, ctx, (c) => done(s, ctx, c, 'world'));
    s.gone = !here(ctx);
    if (s.step > CALM) live(s, ctx);
    if (s.step > at('cat')) oddly(s, ctx);
    if (s.pair.length > 0 && ctx.now >= s.pairTill) mixUp(s, ctx);
    readWall(s, ctx);
    if (here(ctx)) sharpens(s, ctx, BEAT, s.words.includes('then') && s.words.includes('not'));
    if (here(ctx)) mews(s, ctx, BEAT, s.read);
    // Whoever is too important for it goes on being that until somebody says something.
    if (s.own && (alone(ctx) || Math.floor(ctx.now / BEAT) % GRAND === 0) && office(s, true) === 'large') ctx.signal('grand', s.own.keeper);
    if (alone(ctx)) overnight(s, ctx);
    // Whoever writes a habit in the dark has to be told of it.
    if (!lit(s.yard) && (alone(ctx) || Math.floor(ctx.now / BEAT) % 8 === 0)) ctx.signal('dark', 'fire');
    return asleep(ctx) ? FOLDED : alone(ctx) ? NAP : BEAT;
  },

  signals: {
    stone: { say: 'a stone comes', once: true, shows: ['hollow'] },
    dark: { say: 'it is too dark to read', shows: ['hollow'] },
    asleep: { say: 'something dozes off', shows: ['hollow'] },
    gone: { say: 'something has left the yard', shows: ['hollow'] },
    flood: { say: 'the water reaches for the fire', shows: ['drowned'] },
    gale: { say: 'the wind leans on the fire', shows: ['blown'] },
    blaze: { say: 'the fire leans towards the tree', shows: ['burnt'] },
    stalk: { say: 'the cat has seen the bird', shows: ['eaten'] },
    odd: { say: 'something in the yard is out of place' },
    worn: { say: 'nobody listens any more', shows: ['hollow'] },
    frayed: { say: 'a sign falls off an order', once: true, shows: ['hollow'] },
    ...longingSignals,
    ...belowSignals,
    grand: { say: 'somebody is too important for your line on the wall', shows: ['kept-line'] },
  },

  senses: {
    about: { say: 'the one it is about', read: (s) => meaning(s).w, show: sayWord, options: words([option('all', 'everybody'), UNREAD], things) },
    also: { say: 'what it says after that', read: (s) => afterThat(s), show: (v) => (v === 'none' ? 'nothing more' : sayWord(v)), options: words([option('none', 'nothing more'), UNREAD], doings) },
    does: { say: 'what they are to do', read: (s) => meaning(s).d, show: sayWord, options: words([option('name', 'only a name'), UNREAD], (s) => [...doings(s), ...known(s, isIdea).map((w) => option(w))]) },
    whom: { say: 'the one it is done to', read: (s) => meaning(s).o, show: sayWord, options: words([option('none', 'nobody'), UNREAD], things) },
    unread: {
      say: 'what you cannot read of it',
      read: (s) => (!lit(s.yard) ? 'dark' : ['none', 'one'][s.bed ? reading(s, s.bed.row).unread : 0] ?? 'more'),
      show: (v) => UNKNOWN.find((o) => o.value === v)!.say, options: () => UNKNOWN,
    },
    hand: {
      say: 'whoever wrote it', read: (s) => s.bed?.hand ?? 'plain', show: (v) => HANDS[v as Hand],
      options: (s) => (['plain', 'old', 'small'] as const).filter((h) => h === 'plain' || s.step > at(h)).map((h) => option(h, HANDS[h])),
    },
    hard: { say: 'how deep it is cut', read: (s) => s.bed?.hard ?? 0, steps: [1, 2, 3], show: (v) => ['lightly', 'deep', 'deeper', 'right through'][Number(v)] ?? '' },
    ...Object.fromEntries(YARD.map((w) => [w, bodySense(w)])),
    ...belowSenses(sayWord, things),
    word: lastWord,
    office: { say: 'whoever sees to your line on the wall', read: (s, ctx) => (s.own ? office(s, here(ctx), ctx.now) : 'gone'), show: (v) => OFFICE.find((o) => o.value === v)?.say ?? 'not there', options: () => OFFICE },
  },

  deeds: noticed({
    say: {
      say: 'say it aloud', chore: 'saying stones aloud', answers: 'stone', tires: 5,
      can: (s, _, ctx) => readable(s) && !(ctx.habit !== 0 && s.ready) && !kept(s, ctx),
      because: (s, _, ctx) => unread(s, ctx, 'it was about to be said already'),
      act(s, _, ctx) {
        if (ctx.habit !== 0) return (s.ready = true);
        const stone = s.bed!;
        clearBed(s, ctx);
        return sayStone(s, ctx, stone).some((o) => o.r !== 'absent') || stone.row.length === 0;
      },
    },
    aside: {
      say: 'shelve it', chore: 'shelving stones', answers: 'stone',
      can: (s, _, ctx) => s.bed !== null && s.step > at('sleep') && !kept(s, ctx),
      because: (s, _, ctx) => (!s.bed || kept(s, ctx) ? unread(s, ctx, '') : 'there was no shelf yet'),
      act(s, _, ctx) {
        const stone = s.bed!;
        clearBed(s, ctx);
        shelve(s, ctx, stone);
        return true;
      },
    },
    back: {
      say: 'send it back', chore: 'sending stones back', answers: 'stone',
      // Nobody can refuse what they have not read, or a word sent back would never be learnt.
      can: (s, _, ctx) => readable(s) && s.step > at('bird') && !kept(s, ctx) && reading(s, s.bed!.row).unread === 0,
      because: (s, _, ctx) => unread(s, ctx, s.step > at('bird') ? 'there was a word on it that you had not read' : 'nobody would take it back yet'),
      act(s, _, ctx) {
        const { hand, hard } = s.bed!;
        clearBed(s, ctx);
        keep(s, 1);
        s.temper = Math.min(9, s.temper + 3);
        speak(s, ctx, 'back', 3, {}, undefined, () => yes({ hand, hard: hard >= 2, put: s.temper >= 9 }));
        if (alone(ctx) && ++s.tally.back === ALL_NIGHT) byNight(s, ctx, 'night-back');
        return true;
      },
    },
    turn: {
      say: 'turn it round', chore: 'turning stones round', answers: 'stone', about: ['hand'],
      can: (s, _, ctx) => readable(s) && s.step > at('old') && !kept(s, ctx),
      because: (s, _, ctx) => unread(s, ctx, 'nobody had written from the other side yet'),
      act(s) {
        s.bed!.row.reverse();
        return s.bed!.row.join(' ') === s.bed!.mind || s.bed!.hand === 'old';
      },
    },
    swap: {
      say: 'read {this} for {that}, and the other way round', answers: 'stone', about: ['hand'], chore: 'putting right what is mixed up',
      called: ({ this: a, that: b }) => `Read ${a} for ${b}`,
      slots: [{ name: 'this', options: (s) => known(s, isThing).map((w) => option(w)) }, { name: 'that', options: (s) => known(s, isThing).map((w) => option(w)) }],
      can(s, { this: a = '', that: b = '' }, ctx) {
        if (!readable(s) || kept(s, ctx) || s.step <= at('small') || a === b) return false;
        const [x, y] = [signFor(s, a), signFor(s, b)];
        return !!x && !!y && (s.bed!.row.includes(x) || s.bed!.row.includes(y));
      },
      because: (s, { this: a = '', that: b = '' }, ctx) => unread(s, ctx, a === b ? 'both words were the same' : s.step <= at('small') ? 'nobody had mixed anything up yet' : !signFor(s, a) || !signFor(s, b) ? 'one of the words had no sign yet' : 'neither of the two was on the stone'),
      touches: (s, { this: a = '', that: b = '' }) => [[a, b], [b, a]].flatMap(([x, y]) => { const sign = signFor(s, x!); return sign && s.bed?.row.includes(sign) ? [{ what: sign, say: `read “${sayIt(y as Word)}” for it on a stone` }] : []; }),
      act(s, { this: a = '', that: b = '' }) {
        const [x, y] = [signFor(s, a), signFor(s, b)];
        const stone = s.bed!;
        stone.row = stone.row.map((z) => (z === x ? y! : z === y ? x! : z));
        return true;
      },
    },
    take: {
      say: 'take {which} off the shelf', light: true, chore: 'going through the shelf', called: ({ which }) => `Take ${which === '@new' ? 'the newest' : 'the oldest'} down`,
      slots: [{ name: 'which', options: (s, forHabit) => (forHabit ? [option('@old', 'the oldest stone'), option('@new', 'the newest stone')] : s.shelf.map((x) => option(String(x.id), 'this stone'))) }],
      can: (s, { which }, ctx) => !kept(s, ctx) && (which?.startsWith('@') ? s.shelf.length > 0 && !s.bed : s.shelf.some((x) => String(x.id) === which)),
      because: (s, _, ctx) => (kept(s, ctx) ? unread(s, ctx, '') : s.shelf.length === 0 ? 'the shelf was empty' : 'a stone lay in front of you already'),
      act(s, { which }) {
        const stone = which === '@old' ? s.shelf[0]! : which === '@new' ? s.shelf.at(-1)! : s.shelf.find((x) => String(x.id) === which)!;
        s.shelf = s.shelf.filter((x) => x !== stone);
        if (s.bed) s.shelf.push(s.bed);
        // It counts as one that comes.
        [s.bed, s.lying, s.ready, s.rang] = [stone, 0, false, -1];
        return true;
      },
    },
    speak: {
      say: 'say {who}, {does}, {whom}', answers: 'dark', chore: 'saying the same thing again', tires: 3, needs: (s) => s.step > at('water'),
      called: sayingOf,
      slots: SAID, fits: heardAs,
      can: (s, args, ctx) => s.step > at('water') && (rowOf(s, args, ctx)?.length ?? 0) > 0,
      because: unsaid,
      act(s, args, ctx) {
        const row = rowOf(s, args, ctx)!;
        used(s, ctx, row);
        if (ctx.habit !== 0) {
          const { who = '', does = 'name', whom = '' } = args;
          const card = [who, does, takesTwo(does.replace('!', '') as Doing) ? whom : ''].join(' ');
          const use = s.uses[card];
          const n = use && ctx.now - use.at <= FORGOTTEN ? use.n : 0;
          if (n >= WORN) {
            ctx.first('failure', 'worn');
            const said = sayReading(s, row).replace(/\.$/, '');
            const w = reading(s, row).sentence?.all[0]?.w ?? '';
            speak(s, ctx, 'worn', 7, { row: said }, undefined, () => yes({ there: isBody(w) && up(s.yard, w) && (w !== 'moon' || s.yard.moon.up) && w }));
            if (alone(ctx) && ++s.tally.worn === ALL_NIGHT) byNight(s, ctx, 'night-worn', { row: said });
            // Whoever answers that with more of the same is not told again.
            if (s.deaf !== ctx.now) ctx.signal('worn', ctx.subject);
            s.deaf = ctx.now;
            return false;
          }
          s.uses[card] = { n: n + 1, at: ctx.now };
        } else {
          saying(s, row);
          const { all, when } = truth(s, row);
          if (s.read && !s.door && !when && all.length === 1 && same(all[0]!, clause('me', 'go'))) {
            ctx.tell('leave', 20);
            s.door = true;
            return true;
          }
        }
        return utter(s, ctx, row, ctx.habit === 0 ? 'you' : 'habit').some((o) => o.r !== 'absent' && o.r !== 'told');
      },
    },
    off: {
      say: 'take {nail} off its nail', light: true, chore: 'taking orders down', called: ({ nail: n }) => `Take the ${n === '@new' ? 'newest' : 'oldest'} order down`,
      slots: [{ name: 'nail', options: (s, forHabit) => (forHabit ? [option('@old', 'the oldest order'), option('@new', 'the newest order')] : s.nails.map((n) => option(String(n.id), 'this order'))) }],
      can: (s, { nail: n }) => (n?.startsWith('@') ? s.nails.length > 0 : s.nails.some((x) => String(x.id) === n)),
      because: () => 'nothing hung on a nail',
      act(s, { nail: n }) {
        const down = n === '@old' ? s.nails[0] : n === '@new' ? s.nails.at(-1) : s.nails.find((x) => String(x.id) === n);
        s.nails = s.nails.filter((x) => x !== down);
        return true;
      },
    },
    mend: {
      say: 'put the sign back that has fallen off an order', answers: 'frayed',
      can: (s) => s.broken !== null,
      because: () => 'no order had lost a sign',
      act(s, _, ctx) {
        mends(s, ctx);
        return true;
      },
    },
    heed: {
      say: 'let {line} be, or have it kept again', light: true, chore: 'seeing to the lines on the wall', called: () => 'Let a line on the wall be, or have it kept',
      slots: [{ name: 'line', options: (s) => s.lines.filter((i) => s.wall[i]!.says).map((i) => option(String(i), `“${sayReading(s, s.wall[i]!.row).replace(/\.$/, '')}”`)) }],
      can: (s, { line }) => keptLine(s, line) !== undefined,
      because: () => 'nobody had had such a line cut, or it had not been read yet',
      act(s, { line }) {
        const it = keptLine(s, line)!;
        if (it.off) delete it.off;
        else it.off = true;
        return true;
      },
    },
    gloss: {
      say: 'write {word} under {sign}', light: true, chore: 'writing slips', called: ({ word }) => `Write “${word}”`,
      slots: [
        { name: 'word', options: (s, forHabit) => [...s.seen.map((w) => option(w)), ...(!forHabit && s.words.includes('eat') ? [option('doer', 'whoever does it'), option('done', 'whoever it is done to')] : [])] },
        { name: 'sign', options: (s, forHabit) => [...writable(s).map((x) => option(x, shapeOf(x))), ...(!forHabit && s.words.includes('eat') ? [option('order', 'the order')] : [])] },
      ],
      can(s, { sign = '', word = '' }, ctx) {
        if (sign === 'order') return ctx.habit === 0 && (word === 'doer' || word === 'done') && s.first !== word;
        if (!isWritable(s, sign)) return false;
        if (word === '') return sign in s.gloss;
        // A habit takes no slip away that is hanging somewhere.
        return (s.seen as string[]).includes(word) && s.gloss[sign] !== word && (ctx.habit === 0 || (!(sign in s.gloss) && !Object.values(s.gloss).includes(word as Word)));
      },
      because: (s, { sign = '', word = '' }) => (sign in s.gloss ? 'a slip hung under that sign already' : Object.values(s.gloss).includes(word as Word) ? 'that word hung under another sign' : 'you had not seen that sign or that word yet'),
      touches: (_, { sign = '', word = '' }) => [{ what: sign, say: word === '' ? 'took the slip away from under it' : `wrote “${sayIt(word as Word)}” under it` }],
      act(s, { sign = '', word = '' }, ctx) {
        if (sign === 'order') {
          s.first = word as Cipher['first'];
          ctx.first('rule', 'order-of-words');
          return true;
        }
        // There is one slip for each word.
        for (const x of Object.keys(s.gloss)) if (s.gloss[x] === word) delete s.gloss[x];
        if (word === '') delete s.gloss[sign];
        else s.gloss[sign] = word as Word;
        if (ctx.first('rule', 'slip')) ctx.tell('word-first', 7);
        return true;
      },
    },
    ask: {
      comes: () => ['true', 'word-said', 'wish-waits'],
      say: 'say down through the floor: {who}, {does}, {whom}', answers: 'cutout', chore: 'asking for the same stones',
      slots: SAID, called: ({ who = '', does = 'name', whom = 'none' }) => (does === 'name' && (who === '@it' || isBody(who)) ? `Ask for stones about ${who === '@it' ? 'it' : the(who)}` : sayingOf({ who: who === '@it' ? 'it' : who, does, whom }).replace(/^Say/, 'Ask for')),
      fits: heardAs,
      needs: (s) => s.below.been > 0,
      // Of several habits that ask in one moment the first is heard.
      can: (s, args, ctx) => s.below.been > 0 && !s.below.down && !isWornOut(s, ctx.now) && (ctx.habit === 0 || s.below.at !== ctx.now) && (rowOf(s, args, ctx)?.length ?? 0) > 0,
      because: (s, args, ctx) => (s.below.been === 0 ? 'the floor was whole, and nobody down there had heard of you' : isWornOut(s, ctx.now) ? 'whoever carves had put the chisel down' : s.below.at === ctx.now ? 'somebody had asked for something else in the same moment' : unsaid(s, args, ctx)),
      // What nobody has tried yet is not the same thing again.
      dull: (s, args, ctx) => { const w = joins(s, rowOf(s, args, ctx) ?? []); return !w || (isMade(w) && s.coined.tried.includes(w)); },
      act(s, args, ctx) {
        const row = rowOf(s, args, ctx)!;
        if (ctx.habit === 0) saying(s, row);
        const w = joins(s, row);
        if (w) {
          coins(s, ctx, w, (c) => done(s, ctx, c, 'stone'));
          s.below.at = ctx.now;
          return true;
        }
        asksFor(s, ctx, row, truth(s, row), signsOf(s, [clause('me', 'sing', '', { not: true })]));
        return true;
      },
    },
    lay: {
      say: 'lay one sign on the other: {who}', chore: 'laying the same signs on one another',
      // A hand lays any two, and a habit those that a hand has laid.
      slots: [{ name: 'who', options: (s, forHabit) => (forHabit ? found(s).map((w) => option(`=${partsOf(w).map((x) => signOf(s.tongue, x)).join(' ')}`, `“${sayIt(w)}”`)) : SAID[0]!.options(s, false)) }], called: ({ who = '' }, s) => { const w = s && laidOn(s, who.slice(1).split(' ')); return w && w !== 'none' ? `Lay “${sayIt(w)}”` : sayingOf({ who }).replace(/^Say/, 'Lay on one another'); },
      needs: canLay,
      can: (s, args, ctx) => canLay(s) && !s.below.down && laidOn(s, rowOf(s, args, ctx) ?? []) !== undefined,
      because: (s) => (s.below.down ? 'you were down there yourself' : canLay(s) ? 'those were not two signs' : 'nobody had thought of that yet'),
      dull: (s, args, ctx) => (s.coined.tried as readonly (string | undefined)[]).includes(laidOn(s, rowOf(s, args, ctx)!)),
      act(s, args, ctx) {
        const row = rowOf(s, args, ctx)!;
        const w = laidOn(s, row)!;
        if (w === 'none') {
          nothing(s, ctx, row);
          return false;
        }
        coins(s, ctx, w, (c) => done(s, ctx, c, 'stone'));
        // It is a sign from now on, and a habit can say it.
        if (ctx.habit === 0) for (const x of s.signs.slice(-1)) if (isIdea(w) && x === signOf(s.tongue, w)) saying(s, [x]);
        return true;
      },
    },
    ...belowDeeds,
    ...cutDeeds,
    ...latchDeeds,
    obey: {
      say: 'read the wall aloud, to the end', handOnly: true, light: true,
      can: (s) => s.read && !s.door,
      act(s, _, ctx) {
        ctx.tell('obey', 20);
        return (s.door = true);
      },
    },
    out: {
      say: 'go and see who it is', handOnly: true, light: true,
      can: (s, _, ctx) => s.door && !ctx.folded,
      act(_, __, ctx) {
        ctx.crack();
        return true;
      },
    },
  }),

  tasks,
  tales: worded({ ...tales, ...cutTales, ...latchTales, ...belowTales, ...coinedTales, ...longingTales }),

  stands: {
    by: ['say', 'speak', 'off', 'gloss'],
    read: (s) => ({
      order: s.first, ...Object.fromEntries(Object.entries(s.gloss).map(([sign, word]) => [`slip ${sign}`, word])), ...Object.fromEntries(s.nails.map(({ n: _, ...x }) => [`nail ${x.id}`, JSON.stringify(x)])),
    }),
    back(s, was) {
      for (const [key, as] of Object.entries(was)) {
        const [what, of = ''] = key.split(' ');
        if (what === 'order') s.first = as as Cipher['first'];
        else if (what === 'nail') s.nails = [...s.nails.filter((x) => String(x.id) !== of), ...(as === '' ? [] : [{ ...(JSON.parse(as) as Nail), n: 0 }])].sort((a, b) => a.id - b.id);
        else {
          // There is one slip for each word.
          for (const x of Object.keys(s.gloss)) if (x === of || s.gloss[x] === as) delete s.gloss[x];
          if (as !== '') s.gloss[of] = as as Word;
        }
      }
    },
    say(s, was) {
      const keys = Object.keys(was);
      const nails = keys.filter((x) => x.startsWith('nail ')).map((key) => s.nails.find((x) => `nail ${x.id}` === key));
      const slips = keys.filter((x) => x.startsWith('slip ')).map((x) => s.gloss[x.slice(5)]);
      const [hung, written] = [nails.flatMap((x) => x ?? []), slips.flatMap((x) => x ?? [])];
      return [
        hung.length > 0 ? (hung.length === 1 ? `said “${sayReading(s, hung[0]!.row).replace(/\.$/, '')}” aloud, and it hangs on a nail now` : 'said things aloud that hang on nails now') : nails.length > 0 && 'took an order off its nail',
        written.length > 0 ? `wrote ${written.length === 1 ? `“${sayIt(written[0]!)}” on a slip` : `${written.length} slips`}` : slips.length > 0 && 'took a slip away',
        keys.length === 1 && 'order' in was && 'said who comes first in a sentence',
      ].filter(Boolean).join(' and ');
    },
  },

  /** A night is gone through again with the line on the wall that is there by now, and with the floor open. */
  settled(then, now) {
    const [line, way] = [now.own && !then.own, now.below.been > 0 && then.below.been === 0];
    const { ear, crack, by, lamp, been } = now.below;
    return line || way ? { ...then, ...(line && { own: { ...now.own!, n: 0, till: 0 }, cut: now.cut }), ...(way && { below: { ...then.below, ear, crack, by, lamp, been } }) } : undefined;
  },

  gives: { tongue: ({ tongue, gloss }) => ({ ...tongue, gloss }), carving: (s) => carves(s) || begs(s), chalked: (s) => chalked(s) + reserved(s) },

  fares: {
    parts,
    words: {
      fire: ['more of the fire', 'less of the fire'], there: ['more of the yard left', 'less of the yard left'], awake: ['more of it awake', 'less of it awake'],
      wild: ['less running wild', 'more running wild'], said: ['more done of what was said', 'less done of what was said'],
    },
    by: 'the yard and what was said to it',
    say: (mean) => (mean < 300 ? 'There was not much left to talk to.' : mean < 550 ? 'Half of it was understood, and the other half happened anyway.' : mean < 750 ? 'Most of what was said was also meant.' : 'Everybody was there, awake and well spoken to.'),
  },

  memories: {
    offer: (s) => [
      ...s.nails.map((n) => ({ kind: 'law' as const, key: `nail-${n.id}`, say: sayReading(s, n.row), more: 'It hangs on a nail in the yard.', data: { order: n.says } })),
      ...s.signs.filter((x) => s.gloss[x] && s.gloss[x] === wordOf(s.tongue, x)).map((x) => ({
        kind: 'thing' as const, key: `word-${s.gloss[x]}`, say: `The word for ${sayIt(s.gloss[x]!)}`, more: `It looks like ${shapeOf(x)}.`, parting: 'It goes back to being a scratch.', data: { word: s.gloss[x], sign: x },
      })),
    ],
    along: goesAlong,
    take(s, { data }, ctx) {
      const { word, sign, order, lines } = data as { lines?: Carved[]; word?: Word; sign?: Sign; order?: Sentence };
      if (lines) s.wall = inscribe(s.tongue, ctx.before, lines);
      else if (order) {
        // It is said anew: another language has another order for the same words.
        s.nails.push({ id: s.next++, row: [...(order.when ? [...signsOf(s, [order.when]), s.tongue.signs.then] : []), ...signsOf(s, order.all)], says: order, n: 0 });
        ctx.tell('nailed', 12);
      } else if (word && sign) {
        const signs: Record<string, Sign> = s.tongue.signs;
        const other = wordOf(s.tongue, sign);
        const old = signs[word]!;
        // Whatever had that sign gets the one that is free now, wherever either is written.
        const trade = (x: Sign) => (x === sign ? old : x === old ? sign : x);
        if (other) signs[other] = old;
        signs[word] = sign;
        s.gloss = Object.fromEntries(Object.entries(s.gloss).map(([x, w]) => [trade(x), w]));
        s.signs = s.signs.map(trade);
        for (const l of [...s.wall, ...s.nails]) l.row = l.row.map(trade);
        meet(s, sign);
        seen(s, word);
        s.gloss[sign] = word;
        ctx.tell('kept', 12, { what: shapeOf(sign).replace(/^./, (x) => x.toUpperCase()), word: sayIt(word) });
      }
    },
  },
};

function parts(s: Cipher): Part[] {
  const kept = s.kept.length === 0 ? 500 : Math.floor((s.kept.reduce((a, b) => a + b, 0) * 500) / s.kept.length);
  const said = Math.floor(kept / 5);
  const yard = Math.floor((well(s.yard, s.words) * 8 + kept * 2) / 10) - said;
  // Each counts for what it does once all of the yard has been heard of. Until then it is worth more, and that is no news of the yard.
  const { fire, there, awake, wild } = stands(s.yard, s.words);
  const all = Object.entries({ fire, there, awake, wild: -wild }).map(([key, n]) => ({ key, n: n * 8 }));
  return [...all, { key: 'said', n: said }, { n: yard - all.reduce((sum, x) => sum + x.n, 0) }];
}
