import type { Ctx, TaleData } from '../../core/types.ts';
import { lacking } from '../gifts.ts';
import { byHand, HOUR, yes } from '../tongue.ts';
import { falls, wordsFor } from './heard.ts';
import { isGiven } from './longing.ts';
import type { Cipher } from './rules.ts';
import {
  clause, isDoing, isIdea, isJoined, isMade, isNamed, isSingle, parse, partsOf, readAs, sayIt, saySentence, shapeOf, signOf, the, wordOf, wordsOf, type Clause, type Doing, type Idea, type Made, type Named, type Sentence, type Sign, type Single, type Thing,
} from './tongue.ts';
import { speak } from './voice.ts';
import { WANTS } from './words.ts';
import { isBody, present, up, YARD, type Body } from './yard.ts';

/**
 * Whoever carves has light since somebody has been down there, and has begun to notice for what there is no word. Two signs, one cut on top of the other, are a new one. It says first the one and then the
 * other, and it is a word like all the others from then on, for the player, for their habits, and for whoever cuts the stones. The last thing for which there is none is whoever carves. Once they are called
 * something they can be called.
 */
export interface Coined {
  /** When somebody was last there, how often they have come back after a night, and seconds of company, since they were first down there. */
  seen: number;
  nights: number;
  time: number;
  /** How far it has come: nothing yet, the first of these words is on its way, and it has been said. */
  step: 0 | 1 | 2;
  /** The words there are, and when somebody last had a use for each. */
  made: { w: Coin; at: number }[];
  /** All that anybody has tried. */
  tried: Coin[];
  /** What there is no word for, and what has been sent down for it. */
  want: { w: Coin | 'name'; tries: Coin[] } | null;
  /** What there was no word for before, how many of those there is one for, and when that was, in seconds of company and in nights. */
  asked: Coin[];
  found: number;
  at: number;
  night: number;
  /** What somebody has wished for, which has come true. */
  liked: Single | '';
  /** What they would all like to do now, and on how many stones still. */
  vogue: { d: Doing; left: number } | null;
  /** What whoever carves is called, until when they are up in the yard, what they have seen there, and how often they have been. */
  name: Named | '';
  up: number;
  met: Body[];
  visits: number;
  /** So many of the next stones are cut by somebody who knows what they are about. */
  mild: number;
  /** The one line that nobody has told them to cut. */
  line: { row: Sign[]; says: Sentence } | null;
  /** What was done last, to be drawn, and when. */
  just: { all: Clause[]; at: number } | null;
  /** When, in seconds of company, one of these words was last heard that nobody had told to be there. */
  heard: number;
  /** Of which of them it has been told within the last hour what they come to, and when, as `Voice.company` has it. */
  said: Partial<Record<Coin, number>>;
  /** When, in seconds of company, a new one last brought any ennui, and when it was last said that they do not any more. */
  pays: number;
  spent: number;
}
/** What two signs come to. */
export type Coin = Made | Idea;
export const noCoined = (): Coined => ({ seen: -1, nights: 0, time: 0, step: 0, made: [], tried: [], want: null, asked: [], found: 0, at: 0, night: 0, liked: '', vogue: null, name: '', up: 0, met: [], visits: 0, mild: 0, line: null, just: null, heard: 0, said: {}, pays: -1, spent: -1 });

/** So many of these words there are at a time. Whichever nobody has had a use for goes first. */
export const ROOM_FOR = 5;
/** Seconds without anybody that are a night, and seconds of company that will do in its place. */
const NIGHT = 3 * 3600;
const LONG = 600;
/** And between two times that somebody uses one of them without having been told. */
const UNTOLD = 170;
/** Seconds of company between two things that there is no word for. */
const SOON = 24;
const PAUSE = 100;
/** So many words it takes before they look for one for themselves. */
const ENOUGH = 4;
/** Stones on which the others want to do it too. */
const VOGUE = 3;
/** Seconds that whoever carves stays, when somebody is there, and between two things that they look at. */
const STAY = 150;
const LOOKS = 9;
/** And that they wait for whatever they have not seen yet. */
const LINGERS = 120;
const MILD = 12;
/** Seconds of company after which whoever has a name by now is seen to wait for being called. */
const WAITS = 40;

/** Who shows them how it goes, if they are there: whoever is best at it. */
const BEST: Readonly<Partial<Record<Coin, Body>>> = {
  'sleep+sing': 'cat', 'rise+fall': 'bird', 'come+go': 'cat', 'sing+shrink': 'door', 'shrink+go': 'cat', 'rise+sleep': 'bird', 'rise+sing': 'bird', 'fall+grow': 'tree', 'sing+sing': 'bird', 'go+come': 'cat', 'grow+sing': 'cat',
  'fall+sleep': 'tree', 'sing+fall': 'door', 'come+grow': 'cat', 'rise+shrink': 'bird', 'fall+go': 'moon', 'sing+sleep': 'water', 'sleep+come': 'cat', 'rise+grow': 'tree', 'grow+come': 'water', 'come+fall': 'cat', 'sleep+rise': 'bird', 'shrink+sing': 'door', 'sleep+grow': 'tree', 'shrink+sleep': 'cat', 'grow+fall': 'tree',
};
/** The first of them they have come upon by themselves, with something in it that somebody has wished for. */
const FIRST: Readonly<Record<Single, Made>> = { come: 'come+go', go: 'go+come', sleep: 'rise+sleep', grow: 'grow+shrink', shrink: 'sing+shrink', rise: 'rise+fall', fall: 'fall+rise', sing: 'rise+sing' };

const isDown = (s: Cipher): boolean => s.below.down;
/** Two signs that can be cut on top of one another: what they come to. */
export function joins(s: Cipher, row: readonly Sign[]): Made | Named | undefined {
  if (row.length !== 2 || row.some(isJoined)) return undefined;
  const [a, b] = row.map((x) => wordOf(s.tongue, x));
  if (isSingle(a) && isSingle(b)) return `${a}+${b}`;
  const w = `${a}+${b}`;
  return s.coined.want?.w === 'name' && isNamed(w) ? w : undefined;
}
/** The same for any two of them: whatever nobody does is an idea, or no word at all. */
export function laidOn(s: Cipher, row: readonly Sign[]): Coin | Named | 'none' | undefined {
  if (row.length !== 2 || row.some(isJoined)) return undefined;
  const w = `${wordOf(s.tongue, row[0]!)}*${wordOf(s.tongue, row[1]!)}`;
  return joins(s, row) ?? (isIdea(w) ? w : 'none');
}
/** Whether one sign can be laid on another: since a stone has come on which somebody has done it. */
export const canLay = (s: Cipher): boolean => s.coined.step === 2 || s.below.been > 0;
/** What is said happens, by whoever knows the rules of the yard. */
type Happens = (c: Clause) => void;

function keeps(s: Cipher, ctx: Ctx, w: Coin, used: boolean) {
  const { coined } = s;
  const old = coined.made.find((x) => x.w === w);
  if (old) {
    if (used) old.at = ctx.now;
    return;
  }
  coined.made.push({ w, at: used ? ctx.now : 0 });
  const made = signOf(s.tongue, w);
  if (!s.signs.includes(made)) s.signs.push(made);
  if (coined.made.length <= ROOM_FOR) return;
  // What stands on a card, on a nail or on the wall is in use, whether or not anybody has said it lately.
  const on = (x: Coin) => x === w || ctx.habits.some((h) => [...h.dos.flatMap((d) => (d.args.who?.startsWith('=') ? d.args.who.slice(1).split(' ').map((q) => wordOf(s.tongue, q) ?? '') : [])), ...h.dos.map((d) => d.args.does ?? ''), ...h.ifs.flatMap((i) => (i.key === 'word' ? [] : [String(i.v)]))].some((v) => v.replace('!', '') === x)) || [...s.nails, ...(s.own ? [s.own] : [])].some((n) => n.row.includes(signOf(s.tongue, x)));
  const gone = coined.made.filter((x) => !on(x.w)).sort((a, b) => a.at - b.at)[0];
  if (!gone) return;
  coined.made = coined.made.filter((x) => x !== gone);
  const sign = signOf(s.tongue, gone.w);
  s.signs = s.signs.filter((x) => x !== sign);
  s.sayings = s.sayings.filter((x) => !x.split(' ').includes(sign));
}
/** Somebody has said one of them. */
export function used(s: Cipher, ctx: Ctx, row: readonly Sign[]) {
  for (const x of row) if (isJoined(x)) { const old = s.coined.made.find((m) => signOf(s.tongue, m.w) === x); if (old) old.at = ctx.now; }
}

/** Whoever is there and awake, and best at it. */
function shows(s: Cipher, ctx: Ctx, w: Coin): Body | undefined {
  const by = BEST[w];
  if (by && up(s.yard, by)) return by;
  const all = YARD.filter((x) => x !== 'fire' && x !== 'wind' && up(s.yard, x));
  return all[ctx.roll(60, Math.max(1, all.length))] ?? YARD.find((x) => present(s.yard, x));
}

/** Nobody has been below the floor yet, and whoever carves is still taken to be behind the wall. */
const early = (s: Cipher): TaleData => yes({ early: s.below.been === 0 });
/** What such a word comes to is told in its own sentence, and to a hand once more when an hour has gone by, or when a friend had found it. In between there is only what there is to say of any that is known. */
export function tellsOf(s: Cipher, ctx: Ctx, w: Coin, weight: number, d: TaleData, known: boolean, right = false) {
  const { said } = s.coined;
  const now = s.voice.company;
  const hand = byHand(s, ctx);
  const fresh = right || !known || (hand && now - (said[w] ?? -HOUR) >= HOUR);
  if (fresh) s.coined.said = { ...Object.fromEntries(Object.entries(said).filter(([, at]) => now - at < HOUR)), [w]: now };
  const of = isIdea(w) ? 'idea' : 'coin';
  speak(s, ctx, right ? 'coin-right' : fresh ? of : `${of}-known`, weight, { ...d, ...yes({ hand, tried: hand && s.coined.want?.tries.includes(w) }) });
}
/** Seconds of company after which nobody remembers that the last one did. */
const FORGETS = 600;
/** A new word is worth something for as long as somebody has not enough for what they want, and a few times running. Once it is not any more that is said, by what is behind it. */
function spent(s: Cipher, ctx: Ctx): string {
  const { coined } = s;
  const lacks = lacking(ctx, ctx.ennui) > 0;
  if (lacks && ctx.world('stale', 0) <= ctx.now) {
    coined.pays = s.time;
    return '';
  }
  if (coined.pays < 0 || s.time - coined.pays > FORGETS || (coined.spent >= 0 && s.time - coined.spent < HOUR)) return '';
  coined.spent = s.time;
  return lacks ? 'row' : 'enough';
}
/** Two signs have gone down through the crack, one on top of the other. */
export function coins(s: Cipher, ctx: Ctx, w: Coin | Named, happens: Happens) {
  const { coined } = s;
  if (isNamed(w)) return names(s, ctx, w);
  const { want } = coined;
  const known = coined.tried.includes(w);
  if (!known) coined.tried.push(w);
  if (!known && isIdea(w) && ctx.habit === 0) s.longing.made = { w, at: s.time };
  const by = isIdea(w) ? undefined : shows(s, ctx, w);
  const right = want?.w === w;
  keeps(s, ctx, w, right || !want);
  ctx.first('rule', `word-${w}`);
  // What somebody has found is worth more than that it was not what was wanted: the page says that where the riddle stands.
  tellsOf(s, ctx, w, right ? 14 : ctx.habit === 0 ? 12 : 3, { w, by: by ?? '', ...early(s), ...yes({ spent: !known && byHand(s, ctx) && spent(s, ctx) }) }, known, right);
  if (right) {
    Object.assign(coined, { want: null, found: coined.found + 1, at: coined.time, night: coined.nights });
    coined.vogue = { d: w, left: VOGUE };
    const all = wordsFor(ctx);
    if (all.includes(w) && all.every((x) => coined.tried.includes(x))) ctx.tell('all-found', 16, { words: all.map((x) => `“${sayIt(x)}”`).join(', ').replace(/, ([^,]*)$/, ' and $1') });
  }
  if (isIdea(w)) happens(clause('', w));
  else if (by) happens(clause(by, w));
  else falls(ctx, w);
  // What somebody in the yard has just been given was no guess.
  if (!right && want && want.w !== 'name' && ctx.habit === 0 && !isGiven(s, w)) want.tries.push(w);
}
/** Two signs that nobody has ever wanted together. */
export function nothing(s: Cipher, ctx: Ctx, [a, b]: readonly Sign[]) {
  const other = laidOn(s, [b!, a!]);
  speak(s, ctx, 'coin-none', 12, { ...early(s), ...yes({ turned: a !== b && other !== 'none' }) });
}
/** Now and then somebody uses one of these words who has not been told to: it is theirs by now. */
export function untold(s: Cipher, ctx: Ctx, happens: Happens) {
  const { coined } = s;
  if (coined.time - coined.heard < UNTOLD || coined.step < 2 || coined.made.length === 0 || ctx.now < coined.up || isDown(s)) return;
  coined.heard = coined.time;
  const { w } = coined.made[ctx.roll(64, coined.made.length)]!;
  const by = isIdea(w) ? undefined : shows(s, ctx, w);
  if (!isIdea(w) && !by) return;
  ctx.first('rule', 'untold');
  speak(s, ctx, by ? 'untold' : 'untold-idea', 9, { w, by: by ?? '' });
  happens(clause(by ?? '', w));
}
function names(s: Cipher, ctx: Ctx, w: Named) {
  const { coined } = s;
  if (w.split('+').includes('me')) return speak(s, ctx, 'name-you', 12, {});
  coined.name = w;
  Object.assign(coined, { want: null, at: coined.time, night: coined.nights });
  s.signs.push(signOf(s.tongue, w));
  ctx.first('rule', 'named');
  ctx.tell('named', 18, { w });
}

/** Something that a hand had wished for has come true, and there are others there. */
export function comesTrue(s: Cipher, ctx: Ctx, c: Clause) {
  const { coined } = s;
  if (!isDoing(c.d)) return;
  if (isSingle(c.d)) coined.liked = c.d;
  if (c.o === '' && !c.not) coined.vogue = { d: c.d, left: VOGUE };
  const others = YARD.filter((x) => x !== c.w && x !== 'fire' && up(s.yard, x));
  const by = others[ctx.roll(61, Math.max(1, others.length))];
  if (isIdea(c.d)) tellsOf(s, ctx, c.d, 14, { w: c.d }, false);
  else if (isMade(c.d)) speak(s, ctx, 'word-said', 14, { w: c.d, by: c.w, ...early(s) });
  else speak(s, ctx, 'true', 14, { w: c.w, d: c.d, o: c.o, ...yes({ by, many: c.many, one: isBody(c.w) && !c.many }) });
}
/** What the next stone is about, while they all want to do the same. */
export function inVogue(s: Cipher, ctx: Ctx, all: readonly Thing[]): Clause | undefined {
  const { vogue } = s.coined;
  if (!vogue) return undefined;
  if (--vogue.left <= 0) s.coined.vogue = null;
  // An idea is nobody's to do, and so it is said alone.
  if (isIdea(vogue.d)) return clause('', vogue.d);
  const there = all.filter((w) => isBody(w) && present(s.yard, w));
  const w = there[ctx.roll(62, Math.max(1, there.length))];
  return w && clause(w, vogue.d);
}

/** Whoever carves has been told something, by name. */
export function them(s: Cipher, ctx: Ctx, { d }: Clause, follows: boolean): boolean {
  const { coined } = s;
  const here = ctx.now < coined.up;
  if (d === 'come' || d === '' || d === 'rise') {
    if (here) return true;
    if (d === '') return false;
    coined.up = ctx.now + STAY;
    coined.visits += 1;
    ctx.first('place', 'carver');
    if (coined.visits === 1) ctx.tell('up', 18, { w: coined.name });
    else speak(s, ctx, follows ? 'line-kept' : 'up-again', 8, { w: coined.name });
    coined.mild = MILD;
    return true;
  }
  if (!here) return false;
  if (d === 'go' || d === 'fall') goesHome(s, ctx);
  return true;
}
function goesHome(s: Cipher, ctx: Ctx) {
  const { coined } = s;
  coined.up = 0;
  const left = YARD.filter((w) => !coined.met.includes(w));
  if (left.length > 0) return speak(s, ctx, 'home', 9, { w: coined.name, left: the(left[ctx.roll(63, left.length)]!) });
  if (coined.line) return speak(s, ctx, 'home-again', 5, { w: coined.name });
  const w = coined.made.toSorted((a, b) => b.at - a.at)[0]?.w ?? 'rise+fall';
  const who = YARD.filter((x) => x !== 'fire' && present(s.yard, x))[0] ?? 'cat';
  // An idea is nobody's to do, so whoever says it calls them.
  const [when, all] = [clause(isIdea(w) ? '' : present(s.yard, 'cat') ? 'cat' : who, w), [clause(coined.name as Named, 'come')]];
  const signs = (c: Clause) => wordsOf(c, s.tongue).map((x) => signOf(s.tongue, x));
  coined.line = { row: [...signs(when), signOf(s.tongue, 'then'), ...signs(all[0]!)], says: { when, all, stray: [] } };
  ctx.first('rule', 'their-line');
  ctx.tell('their-line', 18, { w: coined.name, line: saySentence(coined.line.says) });
}

/** One beat of somebody looking. True when a stone is to be cut with this on it, before all others. */
export function goesOnBelow(s: Cipher, ctx: Ctx, ticks: number, ready: boolean): Clause | undefined {
  const { coined } = s;
  const deep = s.below.been > 0;
  if ((!deep && !ready) || isDown(s)) return undefined;
  if (coined.seen >= 0 && ctx.now - coined.seen >= NIGHT) coined.nights += 1;
  coined.seen = ctx.now;
  coined.time += ticks;
  const since = coined.time - coined.at;
  if (coined.step === 0) {
    if (deep ? coined.nights === 0 && since < LONG : since < SOON) return undefined;
    Object.assign(coined, { step: 1, at: coined.time });
    const last = parse(s.below.last.split(' ').flatMap((x) => wordOf(s.tongue, x) ?? []), s.tongue).all[0]?.d;
    const first = FIRST[coined.liked || (isSingle(last || undefined) ? (last as Single) : 'rise')];
    const w = partsOf(first).every((x) => s.words.includes(x)) ? first : 'sleep+sing';
    coined.tried.push(w);
    keeps(s, ctx, w, true);
    return clause((['cat', 'bird', 'tree', 'door'] as const).find((x) => up(s.yard, x)) ?? 'fire', w);
  }
  if (coined.up > 0) {
    if (ctx.now >= coined.up) goesHome(s, ctx);
    else if (coined.time % LOOKS < ticks) {
      const w = YARD.find((x) => !coined.met.includes(x) && present(s.yard, x));
      if (w) {
        coined.met.push(w);
        ctx.first('tale', `sees-${w}`);
        speak(s, ctx, 'sees', 13, { w: coined.name, it: w });
      } else if (coined.up - ctx.now < STAY - (coined.met.length < YARD.length ? LINGERS : 30)) goesHome(s, ctx);
    }
    return undefined;
  }
  if (coined.name && coined.visits === 0) {
    if (since >= WAITS && ctx.first('rule', 'waits')) ctx.tell('waits', 14, { w: coined.name });
    return undefined;
  }
  if (coined.step < 2 || (!coined.want && since < SOON)) return undefined;
  // They look for a word for themselves on another day, or after a good while.
  const nameless = deep && !coined.name && coined.found >= ENOUGH;
  if (!coined.want && nameless && (coined.nights !== coined.night || since >= LONG)) {
    coined.want = { w: 'name', tries: [] };
    ctx.first('rule', 'want-name');
    ctx.tell('want-name', 16);
  }
  // What somebody has named for a night goes before any other riddle, and the one that there was until then comes round again.
  const lacks = coined.want?.w === 'name' ? undefined : wordsFor(ctx).find((w) => !coined.tried.includes(w));
  if (lacks && coined.want?.w !== lacks) return asks(s, ctx, lacks);
  // While somebody in the yard wants something nobody asks another riddle.
  if (coined.want || nameless || s.longing.on) return undefined;
  const next = nextWant(s);
  if (since < PAUSE && coined.found > 0 && coined.nights <= coined.night && !next?.leads) return undefined;
  if (!next) return undefined;
  return asks(s, ctx, next.w);
}
/** For that there is no word, and they would like one. */
function asks(s: Cipher, ctx: Ctx, w: Coin): undefined {
  const { coined } = s;
  coined.asked = [...coined.asked.filter((x) => x !== w && x !== coined.want?.w), w];
  coined.want = { w, tries: [] };
  ctx.first('rule', coined.asked.length === 1 ? 'want' : `want-${coined.asked.length}`);
  speak(s, ctx, 'want', 13, { w });
}
/** What there is no word for next, and whether it comes of the last one that was found. */
function nextWant(s: Cipher): { w: Coin; leads: boolean } | undefined {
  const { asked, tried } = s.coined;
  // Before anybody has been down there it is only heard through the wall what they have no word for.
  const all = WANTS.filter(([x, , , after]) => (s.below.been > 0 || isIdea(x)) && !asked.includes(x) && !tried.includes(x) && (!after || tried.includes(after)) && partsOf(x).every((q) => s.words.includes(q)));
  const last = asked.at(-1);
  const leads = all.find(([, , , after]) => after !== undefined && after === last);
  const [w] = leads ?? all[0] ?? [];
  return w && { w, leads: !!leads };
}
/** The riddle that whoever looks at their words has before them: what there is no word for. */
export function sayWant({ coined: { want } }: Cipher): string {
  if (!want) return '';
  if (want.w === 'name') return 'There is no word for whoever carves. Two things out of the yard, one on top of the other.';
  return `Which two signs make “${sayIt(want.w)}”?`;
}
/** Whether this was the last guess at it. */
export const isGuess = ({ coined: { want }, tongue }: Cipher, row: readonly Sign[]): boolean => { const last = want?.tries.at(-1); return !!last && row.includes(signOf(tongue, last)); };
/** What came of the last guess at it. */
export function sayGuess({ coined: { want } }: Cipher): string {
  if (!want || want.w === 'name') return '';
  const last = want.tries.at(-1);
  return last ? `Not “${sayIt(last)}”: ${HOW[nearness(last, want.w)]}` : 'Any two will do for a guess.';
}
/** What was found last, for as long as that is the last thing that has come of what somebody has laid out: this `row`. The two go by the slips under them. */
export function sayFound(s: Cipher, row: readonly Sign[] = []): string {
  const { want, asked, tried, found } = s.coined;
  const last = asked.at(-1);
  if (want || found === 0 || !last || tried.at(-1) !== last || !row.includes(signOf(s.tongue, last))) return '';
  const [a, b] = partsOf(last).map((x) => { const sign = signOf(s.tongue, x); const as = readAs(s.gloss, sign); return as === 'then' ? as : as ? sayIt(as) : shapeOf(sign); }) as [string, string];
  return `“${cap(a)}” on “${b}” is “${sayIt(last)}”. That was it${nextWant(s) ? ', and they are looking for the next one' : ''}.`;
}
const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
/** What two signs would be if one lay on top of the other, for whoever has laid them out: only what has been tried is known. */
export function sayJoined(s: Cipher, row: readonly Sign[]): string {
  const w = canLay(s) ? laidOn(s, row) : undefined;
  return !w ? '' : isNamed(w) ? `Somebody could be called ${sayIt(w)}.` : w !== 'none' && s.coined.tried.includes(w) ? `One on the other they are “${sayIt(w)}”.` : 'One on the other, they might come to something.';
}
/** For whoever has said two signs aloud while somebody is waiting for a word made of two: aloud nothing new comes of them. */
export const SAID_ALOUD = 'Aloud, those were two words, one after the other. They have to lie one on the other.';
type Near = 'head' | 'tail' | 'turned' | 'near' | 'other';
function nearness(w: Coin, want: Coin): Near {
  const [[a, b], [x, y]] = [partsOf(w), partsOf(want)];
  return a === y && b === x ? 'turned' : a === x ? 'head' : b === y ? 'tail' : a === y || b === x ? 'near' : 'other';
}
const HOW: Readonly<Record<Near, string>> = { head: 'only the first is right.', tail: 'only the second is right.', turned: 'the right two, the wrong way round.', near: 'one is right, in the wrong place.', other: 'neither is right.' };
/** What the page says of whoever carves, while there is something to say. */
export const sayThem = ({ coined }: Cipher, now: number): string => (now < coined.up ? `${sayIt(coined.name as Named)} is up here, and so nobody carves.${unseen(coined)}` : '');
const unseen = ({ met }: Coined): string => { const left = YARD.filter((w) => !met.includes(w)); return left.length === 0 || left.length === YARD.length ? '' : ` They have never seen ${left.map((w) => the(w)).join(', ').replace(/, ([^,]*)$/, ' or $1')}.`; };
