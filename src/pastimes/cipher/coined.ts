import type { Ctx, TaleData } from '../../core/types.ts';
import { yes } from '../tongue.ts';
import type { Cipher } from './rules.ts';
import {
  clause, isDoing, isMade, isNamed, isSingle, parse, partsOf, sayIt, saySentence, signOf, the, wordOf, wordsOf, type Clause, type Doing, type Made, type Named, type Sentence, type Sign, type Single, type Thing,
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
  made: { w: Made; at: number }[];
  /** All that anybody has tried. */
  tried: Made[];
  /** What there is no word for, and what has been sent down for it. */
  want: { w: Made | 'name'; tries: Made[] } | null;
  /** What there was no word for before, how many of those there is one for, and when that was, in seconds of company and in nights. */
  asked: Made[];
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
}
export const noCoined = (): Coined => ({ seen: -1, nights: 0, time: 0, step: 0, made: [], tried: [], want: null, asked: [], found: 0, at: 0, night: 0, liked: '', vogue: null, name: '', up: 0, met: [], visits: 0, mild: 0, line: null, just: null });

/** So many of these words there are at a time. Whichever nobody has had a use for goes first. */
export const ROOM_FOR = 5;
/** Seconds without anybody that are a night, and seconds of company that will do in its place. */
const NIGHT = 3 * 3600;
const LONG = 600;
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
const BEST: Readonly<Partial<Record<Made, Body>>> = {
  'sleep+sing': 'cat', 'rise+fall': 'bird', 'come+go': 'cat', 'sing+shrink': 'door', 'shrink+go': 'cat', 'rise+sleep': 'bird', 'rise+sing': 'bird', 'fall+grow': 'tree', 'sing+sing': 'bird', 'go+come': 'cat', 'grow+sing': 'cat',
  'fall+sleep': 'tree', 'sing+fall': 'door', 'come+grow': 'cat', 'rise+shrink': 'bird', 'fall+go': 'moon', 'sing+sleep': 'water', 'sleep+come': 'cat', 'rise+grow': 'tree', 'grow+come': 'water', 'come+fall': 'cat', 'sleep+rise': 'bird', 'shrink+sing': 'door', 'sleep+grow': 'tree', 'shrink+sleep': 'cat', 'grow+fall': 'tree',
};
/** The first of them they have come upon by themselves, with something in it that somebody has wished for. */
const FIRST: Readonly<Record<Single, Made>> = { come: 'come+go', go: 'go+come', sleep: 'rise+sleep', grow: 'grow+shrink', shrink: 'sing+shrink', rise: 'rise+fall', fall: 'fall+rise', sing: 'rise+sing' };

const isDown = (s: Cipher): boolean => s.below.down;
/** Two signs that can be cut on top of one another: what they come to. */
export function joins(s: Cipher, row: readonly Sign[]): Made | Named | undefined {
  if (row.length !== 2 || row.some((x) => x.includes('+'))) return undefined;
  const [a, b] = row.map((x) => wordOf(s.tongue, x));
  if (isSingle(a) && isSingle(b)) return `${a}+${b}`;
  const w = `${a}+${b}`;
  return s.coined.want?.w === 'name' && isNamed(w) ? w : undefined;
}
/** What is said happens, by whoever knows the rules of the yard. */
type Happens = (c: Clause) => void;

function keeps(s: Cipher, ctx: Ctx, w: Made, used: boolean) {
  const { coined } = s;
  const old = coined.made.find((x) => x.w === w);
  if (old) {
    if (used) old.at = ctx.now;
    return;
  }
  coined.made.push({ w, at: used ? ctx.now : 0 });
  const sign = signOf(s.tongue, w);
  if (!s.signs.includes(sign)) s.signs.push(sign);
  if (coined.made.length <= ROOM_FOR) return;
  // What stands on a card, on a nail or on the wall is in use, whether or not anybody has said it lately.
  const on = (x: Made) => x === w || ctx.habits.some((h) => [...h.dos.map((d) => d.args.does ?? ''), ...h.ifs.map((i) => String(i.v))].some((v) => v.replace('!', '') === x)) || [...s.nails, ...(s.own ? [s.own] : [])].some((n) => n.row.includes(signOf(s.tongue, x)));
  const gone = coined.made.filter((x) => !on(x.w)).sort((a, b) => a.at - b.at)[0];
  if (!gone) return;
  coined.made = coined.made.filter((x) => x !== gone);
  s.signs = s.signs.filter((x) => x !== signOf(s.tongue, gone.w));
}
/** Somebody has said one of them. */
export function used(s: Cipher, ctx: Ctx, row: readonly Sign[]) {
  for (const x of row) if (x.includes('+')) { const old = s.coined.made.find((m) => signOf(s.tongue, m.w) === x); if (old) old.at = ctx.now; }
}

/** Whoever is there and awake, and best at it. */
function shows(s: Cipher, ctx: Ctx, w: Made): Body | undefined {
  const by = BEST[w];
  if (by && up(s.yard, by)) return by;
  const all = YARD.filter((x) => x !== 'fire' && x !== 'wind' && up(s.yard, x));
  return all[ctx.roll(60, Math.max(1, all.length))] ?? YARD.find((x) => present(s.yard, x));
}

/** Two signs have gone down through the crack, one on top of the other. */
export function coins(s: Cipher, ctx: Ctx, w: Made | Named, happens: Happens) {
  const { coined } = s;
  if (isNamed(w)) return names(s, ctx, w);
  const { want } = coined;
  const known = coined.tried.includes(w);
  if (!known) coined.tried.push(w);
  const by = shows(s, ctx, w);
  const right = want?.w === w;
  keeps(s, ctx, w, right || !want);
  ctx.first('rule', `word-${w}`);
  const d: TaleData = { w, by: by ?? '' };
  if (!want || want.w === 'name') speak(s, ctx, known ? 'coin-known' : 'coin', 12, d);
  else if (right) {
    Object.assign(coined, { want: null, found: coined.found + 1, at: coined.time, night: coined.nights });
    coined.vogue = { d: w, left: VOGUE };
    speak(s, ctx, 'coin-right', 14, d);
  } else {
    want.tries.push(w);
    speak(s, ctx, `coin-${nearness(w, want.w)}`, 12, d);
  }
  if (by) happens(clause(by, w));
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
  if (isMade(c.d)) speak(s, ctx, 'word-said', 14, { w: c.d, by: c.w });
  else speak(s, ctx, 'true', 14, { w: c.w, d: c.d, o: c.o, ...yes({ by, many: c.many, one: isBody(c.w) && !c.many }) });
}
/** What the next stone is about, while they all want to do the same. */
export function inVogue(s: Cipher, ctx: Ctx, all: readonly Thing[]): Clause | undefined {
  const { vogue } = s.coined;
  if (!vogue) return undefined;
  if (--vogue.left <= 0) s.coined.vogue = null;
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
  const [when, all] = [clause(present(s.yard, 'cat') ? 'cat' : who, w), [clause(coined.name as Named, 'come')]];
  const signs = (c: Clause) => wordsOf(c, s.tongue).map((x) => signOf(s.tongue, x));
  coined.line = { row: [...signs(when), signOf(s.tongue, 'then'), ...signs(all[0]!)], says: { when, all, stray: [] } };
  ctx.first('rule', 'their-line');
  ctx.tell('their-line', 18, { w: coined.name, line: saySentence(coined.line.says) });
}

/** One beat of somebody looking. True when a stone is to be cut with this on it, before all others. */
export function goesOnBelow(s: Cipher, ctx: Ctx, ticks: number): Clause | undefined {
  const { coined } = s;
  if (s.below.been === 0 || isDown(s)) return undefined;
  if (coined.seen >= 0 && ctx.now - coined.seen >= NIGHT) coined.nights += 1;
  coined.seen = ctx.now;
  coined.time += ticks;
  const since = coined.time - coined.at;
  if (coined.step === 0) {
    if (coined.nights === 0 && since < LONG) return undefined;
    Object.assign(coined, { step: 1, at: coined.time });
    const last = parse(s.below.last.split(' ').flatMap((x) => wordOf(s.tongue, x) ?? []), s.tongue).all[0]?.d;
    const w = FIRST[coined.liked || (isSingle(last || undefined) ? (last as Single) : 'rise')];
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
  if (coined.want || coined.step < 2 || since < (coined.found === 0 || coined.nights > coined.night ? SOON : PAUSE)) return undefined;
  if (!coined.name && coined.found >= ENOUGH) {
    if (coined.nights === coined.night && since < LONG) return undefined;
    coined.want = { w: 'name', tries: [] };
    ctx.first('rule', 'want-name');
    ctx.tell('want-name', 16);
    return undefined;
  }
  const [w] = WANTS.find(([x]) => !coined.asked.includes(x) && !coined.tried.includes(x)) ?? [];
  if (!w) return undefined;
  coined.asked.push(w);
  coined.want = { w, tries: [] };
  ctx.first('rule', coined.asked.length === 1 ? 'want' : `want-${coined.asked.length}`);
  speak(s, ctx, 'want', 13, { w });
  return undefined;
}
/** What whoever looks at their words is told of what there is none for, and of the last thing that was sent down for it. */
export function sayWant({ coined: { want } }: Cipher): string {
  if (!want) return '';
  if (want.w === 'name') return 'There is no word for whoever carves. Two things out of the yard, one on top of the other.';
  const last = want.tries.at(-1);
  return `There is no word for “${sayIt(want.w)}”. ${last ? `“${cap(sayIt(last))}”: ${HOW[nearness(last, want.w)]}` : 'Two signs, one on top of the other, might do.'}`;
}
const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
/** What two signs would be if one lay on top of the other, for whoever has laid them out: only what has been tried is known. */
export function sayJoined(s: Cipher, row: readonly Sign[]): string {
  const w = s.below.been > 0 ? joins(s, row) : undefined;
  return !w ? '' : isNamed(w) ? `Somebody could be called ${sayIt(w)}.` : s.coined.tried.includes(w) ? `One on top of the other: “${sayIt(w)}”.` : 'Down the crack they would lie one on top of the other. Nobody has tried that yet.';
}
/** For whoever has said two signs aloud while somebody is waiting for a word made of two: aloud nothing new comes of them. */
export const SAID_ALOUD = 'Aloud, those were two words, one after the other. Down the crack one comes to lie on top of the other.';
type Near = 'head' | 'tail' | 'turned' | 'near' | 'other';
function nearness(w: Made, want: Made): Near {
  const [[a, b], [x, y]] = [partsOf(w), partsOf(want)];
  return a === y && b === x ? 'turned' : a === x ? 'head' : b === y ? 'tail' : a === y || b === x ? 'near' : 'other';
}
const HOW: Readonly<Record<Near, string>> = { head: 'it begins like that.', tail: 'it ends like that.', turned: 'the right two, the wrong way round.', near: 'one of them, but not in that place.', other: 'neither of the two.' };
/** What the page says of whoever carves, while there is something to say. */
export const sayThem = ({ coined }: Cipher, now: number): string => (now < coined.up ? `${sayIt(coined.name as Named)} is up here, and so nobody carves.${unseen(coined)}` : '');
const unseen = ({ met }: Coined): string => { const left = YARD.filter((w) => !met.includes(w)); return left.length === 0 || left.length === YARD.length ? '' : ` They have never seen ${left.map((w) => the(w)).join(', ').replace(/, ([^,]*)$/, ' or $1')}.`; };
